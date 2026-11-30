import { supabase } from '../config/supabase.js';
import { HttpError, h } from '../utils/http.js';

async function resolveUser(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return null;
  // Verifies the JWT with Supabase Auth (not just decoding it).
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user) throw new HttpError(401, 'Your session has expired. Please log in again.');
  const { data: profile, error: pErr } = await supabase.from('users').select('*').eq('id', data.user.id).maybeSingle();
  if (pErr) throw pErr;
  if (!profile) throw new HttpError(401, 'Account profile not found.');
  return profile;
}

export const authenticate = h(async (req, _res, next) => {
  const user = await resolveUser(req);
  if (!user) throw new HttpError(401, 'Please log in to continue.');
  req.user = user;
  next();
});

export const optionalAuth = h(async (req, _res, next) => {
  req.user = await resolveUser(req);
  next();
});

// Role is read from the database on every request, never from the client.
export function requireAdmin(req, _res, next) {
  if (req.user?.role !== 'admin') return next(new HttpError(403, 'Admin access required.'));
  next();
}
