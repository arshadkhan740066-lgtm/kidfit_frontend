'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { useRouter, usePathname } from 'next/navigation';
import {
  apiFetch,
  clearSession,
  getAccessToken,
  getStoredUser,
  setSession,
  StoredUser,
} from './api';

interface AuthContextValue {
  user: StoredUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  setUserProfile: (updated: StoredUser) => void;
  can: (permission: string) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<StoredUser | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const token = getAccessToken();
    const cached = getStoredUser();
    if (!token) {
      setUser(null);
      setLoading(false);
      if (pathname !== '/login') {
        router.replace('/login');
      }
      return;
    }
    if (cached) setUser(cached);
    apiFetch<StoredUser>('/auth/me')
      .then((fresh) => {
        setUser(fresh);
        localStorage.setItem('kidfit_user', JSON.stringify(fresh));
      })
      .catch(() => {
        clearSession();
        setUser(null);
        if (pathname !== '/login') router.replace('/login');
      })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await apiFetch<{
        accessToken: string;
        refreshToken: string;
        user: StoredUser;
      }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setSession(res.accessToken, res.refreshToken, res.user);
      setUser(res.user);
      router.push('/');
    },
    [router],
  );

  const logout = useCallback(async () => {
    try {
      await apiFetch('/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    clearSession();
    setUser(null);
    router.replace('/login');
  }, [router]);

  const setUserProfile = useCallback((updated: StoredUser) => {
    setUser(updated);
    localStorage.setItem('kidfit_user', JSON.stringify(updated));
  }, []);

  const can = useCallback(
    (permission: string) => {
      if (!user) return false;
      if (user.roleName === 'OWNER') return true;
      return user.permissions.includes(permission);
    },
    [user],
  );

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, setUserProfile, can }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
