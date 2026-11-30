import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { supabase } from '../config/supabase.js';
import { h, validate } from '../utils/http.js';
import { optionalAuth } from '../middleware/auth.js';
import { contactSchema } from '../utils/schemas.js';
import { tierOf } from '../utils/entitlement.js';

const router = Router();

const TRAINER_COLS = 'id,name,specialty,bio,experience_years,photo_url';

router.get('/classes', optionalAuth, h(async (req, res) => {
  const { search, category, level, include_past } = req.query;
  let q = supabase.from('fitness_classes')
    .select(`*, trainer:trainers(${TRAINER_COLS})`)
    .order('schedule', { ascending: true });
  if (include_past !== 'true') q = q.gte('schedule', new Date().toISOString());
  if (category && category !== 'all') q = q.eq('category', String(category));
  if (level && level !== 'all') q = q.eq('level', String(level));
  if (search) {
    const s = String(search).replace(/[^\p{L}\p{N}\s-]/gu, '').slice(0, 60);
    if (s) q = q.or(`title.ilike.%${s}%,description.ilike.%${s}%`);
  }
  const { data: classes, error } = await q;
  if (error) throw error;

  const counts = {}; const mine = new Set();
  if (classes.length) {
    const { data: rows, error: bErr } = await supabase.from('class_bookings')
      .select('class_id,user_id').in('class_id', classes.map((c) => c.id)).eq('status', 'booked');
    if (bErr) throw bErr;
    for (const r of rows) {
      counts[r.class_id] = (counts[r.class_id] || 0) + 1;
      if (req.user && r.user_id === req.user.id) mine.add(r.class_id);
    }
  }
  res.json(classes.map((c) => ({
    ...c,
    spots_left: Math.max(0, c.capacity - (counts[c.id] || 0)),
    booked_by_me: mine.has(c.id),
  })));
}));

router.get('/trainers', h(async (_req, res) => {
  const { data, error } = await supabase.from('trainers').select(TRAINER_COLS).order('name');
  if (error) throw error;
  res.json(data);
}));

router.get('/memberships', h(async (_req, res) => {
  const { data, error } = await supabase.from('memberships').select('*').eq('is_active', true).order('tier');
  if (error) throw error;
  res.json(data);
}));

// Programs / nutrition: everyone sees the summary; full content needs an active paid plan of a high enough tier.
router.get('/programs', optionalAuth, h(async (req, res) => {
  const [tier, { data, error }] = await Promise.all([
    tierOf(req.user),
    supabase.from('workout_programs').select('*').order('min_tier').order('created_at'),
  ]);
  if (error) throw error;
  res.json({ tier, items: data.map((p) => {
    const locked = tier < p.min_tier;
    return { ...p, locked, exercises: locked ? [] : p.exercises };
  }) });
}));

router.get('/nutrition', optionalAuth, h(async (req, res) => {
  const [tier, { data, error }] = await Promise.all([
    tierOf(req.user),
    supabase.from('nutrition_plans').select('*').order('calories'),
  ]);
  if (error) throw error;
  res.json({ tier, items: data.map((p) => {
    const locked = tier < p.min_tier;
    return { ...p, locked, meals: locked ? [] : p.meals };
  }) });
}));

const contactLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, limit: 8, standardHeaders: true, legacyHeaders: false,
  message: { error: 'Too many messages from this device. Please try again later.' },
});

router.post('/contact', contactLimiter, validate(contactSchema), h(async (req, res) => {
  const { error } = await supabase.from('contact_messages').insert(req.body);
  if (error) throw error;
  res.status(201).json({ ok: true });
}));

export default router;
