import { Router } from 'express';
import { supabase } from '../config/supabase.js';
import { HttpError, h, validate } from '../utils/http.js';
import { authenticate } from '../middleware/auth.js';
import { expireStale } from '../utils/entitlement.js';
import { bookingSchema, profileSchema, progressSchema, selectPlanSchema } from '../utils/schemas.js';

const router = Router();
router.use(authenticate);

// ---- profile ----
router.get('/me', (req, res) => res.json(req.user));

router.put('/me', validate(profileSchema), h(async (req, res) => {
  const { data, error } = await supabase.from('users').update(req.body).eq('id', req.user.id).select('*').single();
  if (error) throw error;
  res.json(data);
}));

// ---- bookings ----
const BOOKING_SELECT = '*, class:fitness_classes(id,title,category,level,schedule,duration_minutes,location,image_url, trainer:trainers(id,name))';

router.get('/me/bookings', h(async (req, res) => {
  const { data, error } = await supabase.from('class_bookings').select(BOOKING_SELECT)
    .eq('user_id', req.user.id).order('created_at', { ascending: false });
  if (error) throw error;
  res.json(data);
}));

const BOOKING_ERRORS = {
  CLASS_NOT_FOUND: [404, 'That class no longer exists.'],
  CLASS_STARTED: [400, 'This class has already started.'],
  ALREADY_BOOKED: [409, 'You have already booked this class.'],
  CLASS_FULL: [409, 'Sorry, this class is full.'],
};

router.post('/bookings', validate(bookingSchema), h(async (req, res) => {
  const { data, error } = await supabase.rpc('book_class', { p_user: req.user.id, p_class: req.body.class_id });
  if (error) {
    const key = Object.keys(BOOKING_ERRORS).find((k) => error.message?.includes(k));
    if (key) throw new HttpError(...BOOKING_ERRORS[key]);
    if (error.code === '23505') throw new HttpError(409, BOOKING_ERRORS.ALREADY_BOOKED[1]);
    throw error;
  }
  const { data: full, error: fErr } = await supabase.from('class_bookings').select(BOOKING_SELECT).eq('id', data.id).single();
  if (fErr) throw fErr;
  res.status(201).json(full);
}));

router.delete('/bookings/:id', h(async (req, res) => {
  const { data: booking, error } = await supabase.from('class_bookings')
    .select('id,status,class:fitness_classes(schedule)').eq('id', req.params.id).eq('user_id', req.user.id).maybeSingle();
  if (error) throw error;
  if (!booking) throw new HttpError(404, 'Booking not found.');
  if (booking.status === 'cancelled') throw new HttpError(409, 'This booking is already cancelled.');
  if (new Date(booking.class.schedule) <= new Date()) throw new HttpError(400, 'You cannot cancel a class that has already started.');
  const { error: uErr } = await supabase.from('class_bookings')
    .update({ status: 'cancelled', cancelled_at: new Date().toISOString() }).eq('id', booking.id);
  if (uErr) throw uErr;
  res.json({ ok: true });
}));

// ---- membership ----
router.get('/me/membership', h(async (req, res) => {
  await expireStale(req.user.id);
  const { data, error } = await supabase.from('user_memberships')
    .select('*, membership:memberships(*)').eq('user_id', req.user.id).order('created_at', { ascending: false });
  if (error) throw error;
  const current = data.find((m) => ['selected', 'active'].includes(m.status)) || null;
  res.json({ current, history: data.filter((m) => m !== current) });
}));

// Selecting a plan NEVER activates it. It stays 'selected'/'unpaid' until payment is confirmed by an admin.
router.post('/me/membership', validate(selectPlanSchema), h(async (req, res) => {
  await expireStale(req.user.id);
  const { data: plan, error: pErr } = await supabase.from('memberships').select('id,is_active').eq('id', req.body.membership_id).maybeSingle();
  if (pErr) throw pErr;
  if (!plan || !plan.is_active) throw new HttpError(404, 'That plan is not available.');

  const { data: open, error: oErr } = await supabase.from('user_memberships')
    .select('id,status,end_date').eq('user_id', req.user.id).in('status', ['selected', 'active']).maybeSingle();
  if (oErr) throw oErr;
  if (open?.status === 'active') throw new HttpError(409, 'You already have an active membership. You can choose a new plan after it expires.');

  const query = open
    ? supabase.from('user_memberships').update({ membership_id: plan.id }).eq('id', open.id)
    : supabase.from('user_memberships').insert({ user_id: req.user.id, membership_id: plan.id });
  const { data, error } = await query.select('*, membership:memberships(*)').single();
  if (error) throw error;
  res.status(201).json(data);
}));

router.delete('/me/membership', h(async (req, res) => {
  const { data, error } = await supabase.from('user_memberships').update({ status: 'cancelled' })
    .eq('user_id', req.user.id).eq('status', 'selected').select('id');
  if (error) throw error;
  if (!data.length) throw new HttpError(404, 'You have no pending plan selection to remove.');
  res.json({ ok: true });
}));

// ---- progress tracking ----
router.get('/me/progress', h(async (req, res) => {
  const { data, error } = await supabase.from('progress_logs').select('*')
    .eq('user_id', req.user.id).order('log_date', { ascending: false }).limit(90);
  if (error) throw error;
  res.json(data);
}));

router.post('/me/progress', validate(progressSchema), h(async (req, res) => {
  const { data, error } = await supabase.from('progress_logs').insert({ ...req.body, user_id: req.user.id }).select('*').single();
  if (error) throw error;
  res.status(201).json(data);
}));

router.delete('/me/progress/:id', h(async (req, res) => {
  const { data, error } = await supabase.from('progress_logs').delete().eq('id', req.params.id).eq('user_id', req.user.id).select('id');
  if (error) throw error;
  if (!data.length) throw new HttpError(404, 'Entry not found.');
  res.json({ ok: true });
}));

export default router;
