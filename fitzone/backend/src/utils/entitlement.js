import { supabase } from '../config/supabase.js';

// Returns the tier (0 = none, 1-3) of the user's currently ACTIVE, PAID membership.
export async function tierOf(user) {
  if (!user) return 0;
  if (user.role === 'admin') return 3;
  const { data, error } = await supabase
    .from('user_memberships')
    .select('membership:memberships(tier)')
    .eq('user_id', user.id)
    .eq('status', 'active')
    .gt('end_date', new Date().toISOString())
    .limit(1);
  if (error) throw error;
  return data?.[0]?.membership?.tier ?? 0;
}

// Marks memberships whose end date has passed as expired.
export async function expireStale(userId) {
  let q = supabase.from('user_memberships').update({ status: 'expired' })
    .eq('status', 'active').lt('end_date', new Date().toISOString());
  if (userId) q = q.eq('user_id', userId);
  const { error } = await q;
  if (error) throw error;
}
