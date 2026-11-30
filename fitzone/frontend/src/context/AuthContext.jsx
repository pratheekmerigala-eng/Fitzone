import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import { api } from '../lib/api';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null); // row from public.users (includes role)
  const [loading, setLoading] = useState(true);

  const refreshProfile = useCallback(async () => {
    try { const p = await api('/me'); setUser(p); return p; }
    catch { setUser(null); return null; }
  }, []);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return;
      setSession(data.session);
      if (data.session) await refreshProfile();
      if (active) setLoading(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (!s) setUser(null);
      else if (event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') setTimeout(refreshProfile, 0);
    });
    return () => { active = false; subscription.unsubscribe(); };
  }, [refreshProfile]);

  const signIn = useCallback(async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return refreshProfile();
  }, [refreshProfile]);

  const signUp = useCallback(async (fullName, email, password) => {
    const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: fullName } } });
    if (error) throw error;
    if (data.session) await refreshProfile();
    return { needsConfirmation: !data.session };
  }, [refreshProfile]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setUser(null);
  }, []);

  const value = useMemo(() => ({
    session, user, loading, isAdmin: user?.role === 'admin', signIn, signUp, signOut, refreshProfile,
  }), [session, user, loading, signIn, signUp, signOut, refreshProfile]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
