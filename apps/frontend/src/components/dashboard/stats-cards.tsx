'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Cpu, Landmark, Bell, Droplets } from 'lucide-react';

interface StatsData {
  totalDevices: number;
  totalFarms: number;
  activeAlerts: number;
  avgSoilMoisture: number;
}

interface StatsCardsProps {
  data?: StatsData;
  isLoading?: boolean;
}

export function StatsCards({ data, isLoading = false }: StatsCardsProps) {
  const t = useTranslations('dashboard');

  const stats = [
    {
      title: t('totalDevices'),
      value: data?.totalDevices ?? 0,
      icon: Cpu,
      color: 'text-blue-500',
    },
    {
      title: t('totalFarms'),
      value: data?.totalFarms ?? 0,
      icon: Landmark,
      color: 'text-green-500',
    },
    {
      title: t('activeAlerts'),
      value: data?.activeAlerts ?? 0,
      icon: Bell,
      color: 'text-orange-500',
    },
    {
      title: t('avgSoilMoisture'),
      value: data?.avgSoilMoisture ? `${data.avgSoilMoisture}%` : '0%',
      icon: Droplets,
      color: 'text-cyan-500',
    },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {stats.map((stat) => {
        const Icon = stat.icon;
        return (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
              <Icon className={`h-4 w-4 ${stat.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {isLoading ? '...' : stat.value}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
