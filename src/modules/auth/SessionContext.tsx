import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { supabase } from '@/core/supabase';
import { clearFocusDataCache } from '@/core/useFocusData';

import * as authRepository from './authRepository';
import type { PublicUser } from './types';

interface SessionValue {
  user: PublicUser | null;
  /** Kayıtlı oturum Supabase'den okunana kadar true. */
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const SessionContext = createContext<SessionValue | null>(null);

/** Oturum Supabase Auth'ta tutulur; uygulama yeniden açılınca kaldığı yerden devam eder. */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    authRepository
      .getCurrentUser()
      .then((u) => alive && setUser(u))
      .catch(() => alive && setUser(null))
      .finally(() => alive && setLoading(false));

    // Oturum başka bir yoldan kapanırsa (ör. süresi dolarsa) ekran da girişe döner.
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        clearFocusDataCache();
        setUser(null);
      }
    });
    return () => {
      alive = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const next = await authRepository.login(email, password);
    clearFocusDataCache();
    setUser(next);
  }, []);

  const signOut = useCallback(async () => {
    await authRepository.logout();
    clearFocusDataCache();
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, loading, signIn, signOut }), [user, loading, signIn, signOut]);
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionValue {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession, SessionProvider içinde kullanılmalı');
  return ctx;
}
