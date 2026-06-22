'use client';

import { useTranslations } from 'next-intl';
import { StatsCards } from '@/components/dashboard/stats-cards';
import { DeviceStatusChart } from '@/components/dashboard/device-status-chart';
import { SensorTrendsChart } from '@/components/dashboard/sensor-trends-chart';
import { RecentAlertsTable } from '@/components/dashboard/recent-alerts-table';

export default function DashboardPage() {
  const t = useTranslations('dashboard');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">{t('title')}</h1>
      </div>

      <StatsCards />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <DeviceStatusChart />
        <SensorTrendsChart />
      </div>

      <RecentAlertsTable />
    </div>
  );
}
