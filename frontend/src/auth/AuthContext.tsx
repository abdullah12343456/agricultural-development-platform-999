import React, { createContext, useContext, useMemo, useState } from 'react';
import api from '../api/client';
import { AuthUser, tokensStore } from './tokens';

type AuthState = {
  user: AuthUser | null;
  isAuthed: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthCtx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(tokensStore.getUser());

  const value = useMemo<AuthState>(() => {
    return {
      user,
      isAuthed: Boolean(tokensStore.getAccessToken() && tokensStore.getRefreshToken() && user),
      async login(email, password) {
        const resp = await api.post('/auth/login', { email, password });
        const { accessToken, refreshToken, user: u } = resp.data as any;
        tokensStore.setAccessToken(accessToken);
        tokensStore.setRefreshToken(refreshToken);
        tokensStore.setUser(u);
        setUser(u);
      },
      async register(name, email, password) {
        await api.post('/auth/register', { name, email, password });
      },
      async logout() {
        const refreshToken = tokensStore.getRefreshToken();
        tokensStore.clear();
        setUser(null);
        if (refreshToken) {
          try {
            await api.post('/auth/logout', { refreshToken });
          } catch {
            // ignore
          }
        }
      }
    };
  }, [user]);

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
