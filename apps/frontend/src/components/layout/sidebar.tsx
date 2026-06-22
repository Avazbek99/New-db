'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/routing';
import {
  LayoutDashboard,
  Cpu,
  Landmark,
  Bell,
  Lightbulb,
  FileText,
  Map,
  Cloud,
  Droplets,
  Users,
  MapPin,
  Settings,
  ClipboardList,
  ChevronLeft,
  Sprout,
  Activity,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';

interface NavItem {
  href: string;
  label: string;
  icon: React.ElementType;
  adminOnly?: boolean;
}

export function Sidebar() {
  const t = useTranslations('nav');
  const pathname = usePathname();
  const [collapsed, setCollapsed] = React.useState(false);

  const navItems: NavItem[] = [
    { href: '/dashboard', label: t('dashboard'), icon: LayoutDashboard },
    { href: '/devices', label: t('devices'), icon: Cpu },
    { href: '/farms', label: t('farms'), icon: Landmark },
    { href: '/alerts', label: t('alerts'), icon: Bell },
    { href: '/recommendations', label: t('recommendations'), icon: Lightbulb },
    { href: '/reports', label: t('reports'), icon: FileText },
    { href: '/map', label: t('map'), icon: Map },
    { href: '/weather', label: t('weather'), icon: Cloud },
    { href: '/irrigation', label: t('irrigation'), icon: Droplets },
    { href: '/regions', label: t('regions'), icon: MapPin },
    { href: '/users', label: t('users'), icon: Users, adminOnly: true },
    { href: '/settings', label: t('settings'), icon: Settings },
  ];

  return (
    <aside
      className={cn(
        'flex h-full flex-col border-r bg-card transition-all duration-300',
        collapsed ? 'w-16' : 'w-64'
      )}
    >
      <div className="flex h-14 items-center justify-between px-4">
        {!collapsed && (
          <Link href="/dashboard" className="flex items-center gap-2">
            <Sprout className="h-6 w-6 text-primary" />
            <span className="text-lg font-bold">D.B.Agro</span>
          </Link>
        )}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setCollapsed(!collapsed)}
          className={cn(collapsed && 'mx-auto')}
        >
          <ChevronLeft
            className={cn('h-4 w-4 transition-transform', collapsed && 'rotate-180')}
          />
        </Button>
      </div>

      <Separator />

      <nav className="flex-1 overflow-y-auto p-2">
        <ul className="space-y-1">
          {navItems.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={cn(
                    'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                    'hover:bg-accent hover:text-accent-foreground',
                    isActive && 'bg-accent text-accent-foreground',
                    collapsed && 'justify-center px-2'
                  )}
                  title={collapsed ? item.label : undefined}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {!collapsed && <span>{item.label}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <Separator />

      <div className="p-2">
        <Link
          href="/settings"
          className={cn(
            'flex items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground',
            collapsed && 'justify-center px-2'
          )}
        >
          <Activity className="h-4 w-4 shrink-0" />
          {!collapsed && <span>{t('audit')}</span>}
        </Link>
      </div>
    </aside>
  );
}
