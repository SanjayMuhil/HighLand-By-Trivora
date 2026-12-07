'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { User } from '@/lib/types';
import { api, subscribeDemoStoreChange } from '@/src/lib/api';
import { usePrefersReducedMotion } from '@/src/utils/usePrefersReducedMotion';

export type AuthUser = User;

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  setUser: (next: AuthUser | null) => void;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const prefersReducedMotion = usePrefersReducedMotion();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const res = await api.auth.getSession();
      setUser(res.user);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const syncSession = () => {
      api.auth
        .getSession()
        .then((res) => {
          if (active) setUser(res.user);
        })
        .catch(() => {
          if (active) setUser(null);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    };

    syncSession();
    const unsub = subscribeDemoStoreChange(syncSession);
    return () => {
      active = false;
      unsub();
    };
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.auth.logout();
    } finally {
      setUser(null);
    }
  }, []);

  return (
    <MotionConfig reducedMotion="never" skipAnimations={prefersReducedMotion}>
      <AuthContext.Provider value={{ user, loading, setUser, refreshUser, logout }}>
        {children}
      </AuthContext.Provider>
    </MotionConfig>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
