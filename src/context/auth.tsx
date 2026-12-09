'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { AdminPermission, AdminSession } from '@/types/admin';

type LoginCredentials =
  | { mode: 'super-admin'; accessKey: string }
  | { mode: 'admin'; username: string; password: string };

type AuthContextValue = {
  user: AdminSession | null;
  loading: boolean;
  refresh: () => Promise<AdminSession | null>;
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => Promise<void>;
  can: (permission: AdminPermission) => boolean;
};

const AuthContext = createContext<AuthContextValue | null>(null);

async function readJson(response: Response) {
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || 'Authentication request failed.');
  return result;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AdminSession | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch('/api/auth/session', { cache: 'no-store' });
      if (!response.ok) {
        setUser(null);
        return null;
      }
      const result = await response.json() as { user: AdminSession };
      setUser(result.user);
      return result.user;
    } catch {
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(refresh);
  }, [refresh]);

  const login = useCallback(async (credentials: LoginCredentials) => {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
    });
    const result = await readJson(response) as { user: AdminSession };
    setUser(result.user);
  }, []);

  const logout = useCallback(async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
  }, []);

  const can = useCallback((permission: AdminPermission) =>
    user?.role === 'SUPER_ADMIN' || Boolean(user?.permissions?.includes(permission)), [user]);

  const value = useMemo(() => ({ user, loading, refresh, login, logout, can }), [user, loading, refresh, login, logout, can]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider.');
  return value;
}
