'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useRouter } from '@/i18n/routing';
import { useAuthStore } from '@/store/auth-store';

const PUBLIC_PATHS = ['/login', '/register', '/forgot-password', '/reset-password'];

/**
 * Auth Provider
 *
 * Wraps the dashboard layout and redirects unauthenticated users to login.
 * Also handles role-based route protection.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, tokens } = useAuthStore();

  const isPublicPath = PUBLIC_PATHS.some((path) => pathname?.includes(path));
  const isAuthenticated = !!tokens?.accessToken && !!user;

  useEffect(() => {
    if (!isPublicPath && !isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, isPublicPath, router]);

  // Admin-only routes
  useEffect(() => {
    if (!user) return;

    const adminPaths = ['/users', '/audit'];
    const isAdminPath = adminPaths.some((path) => pathname?.includes(path));

    if (isAdminPath && !['SUPER_ADMIN', 'REGIONAL_ADMIN'].includes(user.role)) {
      router.push('/dashboard');
    }
  }, [user, pathname, router]);

  if (!isPublicPath && !isAuthenticated) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return <>{children}</>;
}
