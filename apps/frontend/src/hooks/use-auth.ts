'use client';

import { useState, useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth-store';
import { api } from '@/lib/api';

interface LoginCredentials {
  email: string;
  password: string;
}

interface RegisterData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
}

interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    roles: string[];
    locale: string;
    regionId?: string;
  };
}

export function useAuth() {
  const router = useRouter();
  const { user, tokens, setUser, setTokens, clearAuth } = useAuthStore();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isAuthenticated = !!tokens?.accessToken && !!user;

  const login = useCallback(async (credentials: LoginCredentials) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await api.post<{ data: LoginResponse }>('/auth/login', credentials);
      const data = response.data;

      setUser({
        id: data.user.id,
        email: data.user.email,
        firstName: data.user.firstName,
        lastName: data.user.lastName,
        role: data.user.roles[0],
        permissions: [],
      });
      setTokens({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
      });

      router.push('/dashboard');
      return data;
    } catch (err: any) {
      const message = err?.message || 'Login failed';
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [setUser, setTokens, router]);

  const register = useCallback(async (data: RegisterData) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await api.post<{ data: any }>('/auth/register', data);
      router.push('/login');
      return response.data;
    } catch (err: any) {
      const message = err?.message || 'Registration failed';
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [router]);

  const logout = useCallback(async () => {
    try {
      if (tokens?.refreshToken) {
        await api.post('/auth/logout', { refreshToken: tokens.refreshToken }).catch(() => {});
      }
    } finally {
      clearAuth();
      router.push('/login');
    }
  }, [tokens, clearAuth, router]);

  const refreshToken = useCallback(async () => {
    if (!tokens?.refreshToken) return false;

    try {
      const response = await api.post<{ data: { accessToken: string; refreshToken: string } }>(
        '/auth/refresh',
        { refreshToken: tokens.refreshToken },
      );
      setTokens({
        accessToken: response.data.accessToken,
        refreshToken: response.data.refreshToken,
      });
      return true;
    } catch {
      clearAuth();
      return false;
    }
  }, [tokens, setTokens, clearAuth]);

  // Auto-refresh token before expiry (every 13 minutes for 15min tokens)
  useEffect(() => {
    if (!isAuthenticated) return;

    const interval = setInterval(() => {
      refreshToken();
    }, 13 * 60 * 1000);

    return () => clearInterval(interval);
  }, [isAuthenticated, refreshToken]);

  return {
    user,
    login,
    register,
    logout,
    refreshToken,
    isLoading,
    isAuthenticated,
    error,
  };
}
