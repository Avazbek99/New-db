'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { usePathname } from '@/i18n/routing';
import { LogOut, User, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/common/theme-toggle';
import { LanguageSwitcher } from '@/components/common/language-switcher';
import { useAuth } from '@/hooks/use-auth';
import { cn } from '@/lib/utils';

export function Header() {
  const t = useTranslations('nav');
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [dropdownOpen, setDropdownOpen] = React.useState(false);
  const dropdownRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const breadcrumbs = React.useMemo(() => {
    const segments = pathname.split('/').filter(Boolean);
    return segments.map((segment, index) => {
      const label = t(segment as any) || segment.charAt(0).toUpperCase() + segment.slice(1);
      return { label, isLast: index === segments.length - 1 };
    });
  }, [pathname, t]);

  return (
    <header className="flex h-14 items-center justify-between border-b bg-card px-6">
      <nav className="flex items-center gap-1 text-sm text-muted-foreground">
        {breadcrumbs.map((crumb, index) => (
          <React.Fragment key={index}>
            {index > 0 && <ChevronRight className="h-3 w-3" />}
            <span
              className={cn(
                crumb.isLast && 'font-medium text-foreground'
              )}
            >
              {crumb.label}
            </span>
          </React.Fragment>
        ))}
      </nav>

      <div className="flex items-center gap-2">
        <ThemeToggle />
        <LanguageSwitcher />

        <div className="relative" ref={dropdownRef}>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="rounded-full"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-medium text-primary-foreground">
              {user?.firstName?.[0] || <User className="h-4 w-4" />}
            </div>
          </Button>
          {dropdownOpen && (
            <div className="absolute right-0 top-full mt-1 w-48 rounded-md border bg-popover p-1 shadow-md z-50">
              {user && (
                <div className="px-2 py-1.5 text-sm">
                  <p className="font-medium">{user.firstName} {user.lastName}</p>
                  <p className="text-xs text-muted-foreground">{user.email}</p>
                </div>
              )}
              <div className="my-1 h-px bg-border" />
              <button
                onClick={() => {
                  logout();
                  setDropdownOpen(false);
                }}
                className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm text-destructive hover:bg-accent"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
