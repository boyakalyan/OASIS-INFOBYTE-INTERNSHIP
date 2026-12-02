import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react';
import { apiRequest, setCsrfToken } from '../api/client';
import type { User } from '../types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string, adminOnly?: boolean) => Promise<User>;
  register: (data: { email: string; name: string; phone?: string; password: string }) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const res = await apiRequest<{ user: User; csrfToken?: string }>('/auth/me');
      if (res.csrfToken) setCsrfToken(res.csrfToken);
      setUser(res.user);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = useCallback(async (email: string, password: string, adminOnly = false) => {
    const endpoint = adminOnly ? '/auth/admin/login' : '/auth/login';
    const res = await apiRequest<{ user: User; csrfToken?: string }>(endpoint, {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (res.csrfToken) setCsrfToken(res.csrfToken);
    setUser(res.user);
    return res.user;
  }, []);

  const register = useCallback(
    async (data: { email: string; name: string; phone?: string; password: string }) => {
      const res = await apiRequest<{ user: User; csrfToken?: string }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      if (res.csrfToken) setCsrfToken(res.csrfToken);
      setUser(res.user);
      return res.user;
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } catch {
      // Ignore logout network errors
    }
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
