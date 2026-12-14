import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase, supabaseConfigured, supabaseUrl } from './supabase';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<string | null>;
  signUp: (email: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function clearLocalAuth() {
  const projectRef = supabaseUrl.match(/^https?:\/\/([^./]+)\./)?.[1];
  if (projectRef) localStorage.removeItem(`sb-${projectRef}-auth-token`);
  sessionStorage.clear();
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!supabaseConfigured) {
      setLoading(false);
      return;
    }

    supabase.auth.getSession()
      .then(async ({ data: { session } }) => {
        if (!session) {
          setSession(null);
          return;
        }

        const { data: userData, error: userError } = await supabase.auth.getUser(session.access_token);
        if (userError || !userData.user) {
          clearLocalAuth();
          setSession(null);
          return;
        }

        let activeSession = session;
        if (!session.user.app_metadata?.role) {
          const { data: refreshed } = await supabase.auth.refreshSession();
          activeSession = refreshed.session ?? session;
        }
        const stored = sessionStorage.getItem('_uid');
        if (stored && stored !== activeSession.user.id) {
          sessionStorage.clear();
        }
        sessionStorage.setItem('_uid', activeSession.user.id);
        setSession(activeSession);
      })
      .catch(() => {
        clearLocalAuth();
        setSession(null);
      })
      .finally(() => {
        setLoading(false);
      });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session?.user) {
        const stored = sessionStorage.getItem('_uid');
        if (stored && stored !== session.user.id) {
          sessionStorage.clear();
        }
        sessionStorage.setItem('_uid', session.user.id);
      } else if (event === 'SIGNED_OUT') {
        sessionStorage.clear();
      }
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  async function signIn(email: string, password: string): Promise<string | null> {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return error.message;
    return null;
  }

  async function signUp(email: string, password: string): Promise<string | null> {
    const { error } = await supabase.auth.signUp({ email, password });
    if (error) return error.message;
    return null;
  }

  async function signOut(): Promise<void> {
    await supabase.auth.signOut({ scope: 'local' }).catch(() => undefined);
    clearLocalAuth();
    setSession(null);
  }

  const user = session?.user ?? null;
  const isAdmin = user?.app_metadata?.role === 'admin';

  return (
    <AuthContext.Provider value={{ session, user, loading, signIn, signUp, signOut, isAdmin }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
