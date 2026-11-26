import React, { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../api/client';
import { UserSummary } from '../types';

interface AuthContextValue {
  user: UserSummary | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserSummary | null>(() => {
    const raw = localStorage.getItem('qf_user');
    return raw ? JSON.parse(raw) : null;
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('qf_token');
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .get<UserSummary>('/auth/me')
      .then((res) => {
        setUser(res.data);
        localStorage.setItem('qf_user', JSON.stringify(res.data));
      })
      .catch(() => {
        localStorage.removeItem('qf_token');
        localStorage.removeItem('qf_user');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email: string, password: string) => {
    const res = await api.post('/auth/login', { email, password });
    localStorage.setItem('qf_token', res.data.token);
    localStorage.setItem('qf_user', JSON.stringify(res.data.user));
    setUser(res.data.user);
  };

  const register = async (name: string, email: string, password: string) => {
    const res = await api.post('/auth/register', { name, email, password, role: 'CUSTOMER' });
    localStorage.setItem('qf_token', res.data.token);
    localStorage.setItem('qf_user', JSON.stringify(res.data.user));
    setUser(res.data.user);
  };

  const logout = () => {
    localStorage.removeItem('qf_token');
    localStorage.removeItem('qf_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
