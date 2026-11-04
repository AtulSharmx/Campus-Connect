import type { Session } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { Profile } from '@/types/database';

type AuthState = {
  ready: boolean;
  session: Session | null;
  profile: Profile | null;
  /** False while the signed-in user's profile is still loading (e.g. right after login). */
  profileReady: boolean;
  refreshProfile: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(!isSupabaseConfigured);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileFor, setProfileFor] = useState<string | null>(null);
  const currentUser = useRef<string | undefined>(undefined);

  const loadProfile = useCallback(async (userId: string | undefined): Promise<void> => {
    currentUser.current = userId;
    if (!userId) {
      setProfile(null);
      return setProfileFor(null);
    }
    const fetch = () => supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
    let res = await fetch();
    // Offline or a server hiccup is not "no profile": keep the spinner and try again, instead of
    // sending a set-up club to its setup screen or the team to "this website is not for you".
    while (res.error && currentUser.current === userId) {
      await new Promise((r) => setTimeout(r, 3000));
      res = await fetch();
    }
    if (currentUser.current !== userId) return; // logged out or switched meanwhile
    setProfile(res.data);
    setProfileFor(userId);
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session);
      // Not awaited: offline it keeps retrying, and the layout shows a spinner until it lands.
      loadProfile(data.session?.user.id);
      setReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      // Supabase advises against awaiting other supabase calls inside this callback.
      setTimeout(() => loadProfile(s?.user.id), 0);
    });
    return () => sub.subscription.unsubscribe();
  }, [loadProfile]);

  const refreshProfile = useCallback(() => loadProfile(session?.user.id), [loadProfile, session]);
  // Token refreshes reload the same user's profile without flipping this back to false.
  const profileReady = !session || profileFor === session.user.id;

  return (
    <AuthContext.Provider value={{ ready, session, profile, profileReady, refreshProfile }}>{children}</AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
