import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { readJson, removeKey, writeJson } from '@/core/storage';
import { ensureAllSeeded } from '@/modules/seed';

import * as authRepository from './authRepository';
import type { PublicUser } from './types';

const SESSION_KEY = 'session';

interface SessionValue {
  user: PublicUser | null;
  /** Depo hazırlanıp kayıtlı oturum okunana kadar true. */
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        await ensureAllSeeded();
        const userId = await readJson<string | null>(SESSION_KEY, null);
        if (userId) setUser(await authRepository.getUserById(userId));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const u = await authRepository.login(email, password);
    await writeJson(SESSION_KEY, u.id);
    setUser(u);
  }, []);

  const signOut = useCallback(async () => {
    await removeKey(SESSION_KEY);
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
