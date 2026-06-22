'use client';

import { useCallback } from 'react';
import { useAuthStore } from '@/store/auth-store';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

interface FetchOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  params?: Record<string, string>;
}

export function useApi() {
  const tokens = useAuthStore((state) => state.tokens);

  const request = useCallback(
    async <T>(path: string, options: FetchOptions = {}): Promise<T> => {
      const { body, params, headers: customHeaders, ...rest } = options;

      const url = new URL(`${BASE_URL}${path}`);
      if (params) {
        Object.entries(params).forEach(([key, value]) => {
          url.searchParams.append(key, value);
        });
      }

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...(customHeaders as Record<string, string>),
      };

      if (tokens?.accessToken) {
        headers['Authorization'] = `Bearer ${tokens.accessToken}`;
      }

      const response = await fetch(url.toString(), {
        ...rest,
        headers,
        body: body ? JSON.stringify(body) : undefined,
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({ message: 'Request failed' }));
        throw new Error(error.message || `HTTP ${response.status}`);
      }

      if (response.status === 204) {
        return undefined as T;
      }

      return response.json();
    },
    [tokens]
  );

  const get = useCallback(
    <T>(path: string, params?: Record<string, string>) =>
      request<T>(path, { method: 'GET', params }),
    [request]
  );

  const post = useCallback(
    <T>(path: string, body?: unknown) =>
      request<T>(path, { method: 'POST', body }),
    [request]
  );

  const patch = useCallback(
    <T>(path: string, body?: unknown) =>
      request<T>(path, { method: 'PATCH', body }),
    [request]
  );

  const del = useCallback(
    <T>(path: string) => request<T>(path, { method: 'DELETE' }),
    [request]
  );

  return { get, post, patch, delete: del, request };
}
