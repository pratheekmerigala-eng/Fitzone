import { Router } from 'express';
import multer from 'multer';
import crypto from 'node:crypto';
import { supabase } from '../config/supabase.js';
import { HttpError, h, validate } from '../utils/http.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';
import { expireStale } from '../utils/entitlement.js';
import {
  activateSchema, classSchema, membershipSchema, nutritionSchema, programSchema,
  roleSchema, statusSchema, trainerSchema,
} from '../utils/schemas.js';

const router = Router();
// Every admin route is protected: valid Supabase JWT + role='admin' read from the database.
router.use(authenticate, requireAdmin);

// Generic CRUD for simple catalogue tables.
function crud(path, table, schema, select = '*', order = { column: 'created_at', ascending: false }) {
  router.get(`/${path}`, h(async (_req, res) => {
    const { data, error } = await supabase.from(table).select(select).order(order.column, { ascending: order.ascending });
    if (error) throw error;
    res.json(data);
  }));
  router.post(`/${path}`, validate(schema), h(async (req, res) => {
    const { data, error } = await supabase.from(table).insert(req.body).select(select).single();
    if (error) throw error;
    res.status(201).json(data);
  }));
  router.put(`/${path}/:id`, validate(schema), h(async (req, res) => {
    const { data, error } = await supabase.from(table).update(req.body).eq('id', req.params.id).select(select).single();
    if (error) throw error;
    res.json(data);
  }));
  router.delete(`/${path}/:id`, h(async (req, res) => {
    const { error } = await supabase.from(table).delete().eq('id', req.params.id);
    if (error) throw error;
    res.json({ ok: true });
  }));
}

crud('classes', 'fitness_classes', classSchema, '*, trainer:trainers(id,name)', { column: 'schedule', ascending: true });
crud('trainers', 'trainers', trainerSchema, '*', { column: 'name', ascending: true });
crud('memberships', 'memberships', membershipSchema, '*', { column: 'tier', ascending: true });
crud('programs', 'workout_programs', programSchema);
crud('nutrition', 'nutrition_plans', nutritionSchema);

// ---- stats ----
async function count(table, apply) {
  let q = supabase.from(table).select('*', { count: 'exact', head: true });
  if (apply) q = apply(q);
  const { count: c, error } = await q;
  if (error) throw error;
  return c ?? 0;
}

router.get('/stats', h(async (_req, res) => {
  await expireStale();
  const now = new Date().toISOString();
  const [users, bookings, activeMemberships, pendingPayments, trainers, classes, unreadMessages] = await Promise.all([
    count('users'),
    count('class_bookings', (q) => q.eq('status', 'booked')),
    count('user_memberships', (q) => q.eq('status', 'active').gt('end_date', now)),
    count('user_memberships', (q) => q.eq('status', 'selected')),
    count('trainers'),
    count('fitness_classes', (q) => q.gte('schedule', now)),
    count('contact_messages', (q) => q.eq('status', 'unread')),
  ]);
  res.json({ users, bookings, activeMemberships, pendingPayments, trainers, upcomingClasses: classes, unreadMessages });
}));

// ---- bookings ----
router.get('/bookings', h(async (_req, res) => {
  const { data, error } = await supabase.from('class_bookings')
    .select('*, user:users(full_name,email), class:fitness_classes(title,schedule)')
    .order('created_at', { ascending: false }).limit(300);
  if (error) throw error;
  res.json(data);
}));

router.patch('/bookings/:id', validate(statusSchema(['booked', 'cancelled'])), h(async (req, res) => {
  const patch = { status: req.body.status, cancelled_at: req.body.status === 'cancelled' ? new Date().toISOString() : null };
  const { data, error } = await supabase.from('class_bookings').update(patch).eq('id', req.params.id).select('id').maybeSingle();
  if (error) throw error;
  if (!data) throw new HttpError(404, 'Booking not found.');
  res.json({ ok: true });
}));

// ---- subscriptions (user_memberships) ----
router.get('/subscriptions', h(async (_req, res) => {
  await expireStale();
  const { data, error } = await supabase.from('user_memberships')
    .select('*, user:users(full_name,email,phone), membership:memberships(name,price_inr,duration_days)')
    .order('created_at', { ascending: false }).limit(300);
  if (error) throw error;
  res.json(data);
}));

// Activation = an admin confirms real payment was received (reference required).
router.patch('/subscriptions/:id/activate', validate(activateSchema), h(async (req, res) => {
  const { data: sub, error } = await supabase.from('user_memberships')
    .select('id,status,membership:memberships(duration_days)').eq('id', req.params.id).maybeSingle();
  if (error) throw error;
  if (!sub) throw new HttpError(404, 'Subscription not found.');
  if (sub.status !== 'selected') throw new HttpError(409, 'Only a pending (selected) plan can be activated.');
  const start = new Date();
  const end = new Date(start.getTime() + sub.membership.duration_days * 86400000);
  const { error: uErr } = await supabase.from('user_memberships').update({
    status: 'active', payment_status: 'paid', payment_reference: req.body.payment_reference,
    start_date: start.toISOString(), end_date: end.toISOString(),
  }).eq('id', sub.id);
  if (uErr) throw uErr;
  res.json({ ok: true });
}));

router.patch('/subscriptions/:id/cancel', h(async (req, res) => {
  const { data, error } = await supabase.from('user_memberships').update({ status: 'cancelled' })
    .eq('id', req.params.id).in('status', ['selected', 'active']).select('id');
  if (error) throw error;
  if (!data.length) throw new HttpError(404, 'No open subscription with that id.');
  res.json({ ok: true });
}));

// ---- contact messages ----
router.get('/messages', h(async (_req, res) => {
  const { data, error } = await supabase.from('contact_messages').select('*').order('created_at', { ascending: false }).limit(300);
  if (error) throw error;
  res.json(data);
}));
router.patch('/messages/:id', validate(statusSchema(['read', 'unread'])), h(async (req, res) => {
  const { error } = await supabase.from('contact_messages').update({ status: req.body.status }).eq('id', req.params.id);
  if (error) throw error;
  res.json({ ok: true });
}));
router.delete('/messages/:id', h(async (req, res) => {
  const { error } = await supabase.from('contact_messages').delete().eq('id', req.params.id);
  if (error) throw error;
  res.json({ ok: true });
}));

// ---- users ----
router.get('/users', h(async (_req, res) => {
  const { data, error } = await supabase.from('users').select('id,full_name,email,phone,role,created_at').order('created_at', { ascending: false }).limit(500);
  if (error) throw error;
  res.json(data);
}));
router.patch('/users/:id/role', validate(roleSchema), h(async (req, res) => {
  if (req.params.id === req.user.id) throw new HttpError(400, 'You cannot change your own role.');
  const { error } = await supabase.from('users').update({ role: req.body.role }).eq('id', req.params.id);
  if (error) throw error;
  res.json({ ok: true });
}));

// ---- trainer photo upload (Supabase Storage) ----
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => cb(/^image\/(jpeg|png|webp)$/.test(file.mimetype) ? null : new HttpError(400, 'Upload a JPG, PNG or WebP image.'), true),
});
const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

router.post('/upload/trainer-photo', (req, res, next) => {
  upload.single('file')(req, res, (err) => {
    if (err?.code === 'LIMIT_FILE_SIZE') return next(new HttpError(400, 'Image must be 2 MB or smaller.'));
    next(err);
  });
}, h(async (req, res) => {
  if (!req.file) throw new HttpError(400, 'No file uploaded.');
  const path = `${crypto.randomUUID()}.${EXT[req.file.mimetype]}`;
  const { error } = await supabase.storage.from('trainer-photos').upload(path, req.file.buffer, { contentType: req.file.mimetype });
  if (error) throw error;
  const { data } = supabase.storage.from('trainer-photos').getPublicUrl(path);
  res.status(201).json({ url: data.publicUrl });
}));

export default router;
