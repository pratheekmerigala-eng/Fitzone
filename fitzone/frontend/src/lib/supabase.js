import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isConfigured = Boolean(url && anon);

// Browser client: ANON key only. Used for Supabase Auth; all data goes through our Express API.
export const supabase = createClient(url || 'http://localhost', anon || 'missing-key', {
  auth: { persistSession: true, autoRefreshToken: true },
});
