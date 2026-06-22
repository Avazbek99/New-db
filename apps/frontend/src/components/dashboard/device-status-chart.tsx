'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface DeviceStatusData {
  name: string;
  value: number;
  color: string;
}

interface DeviceStatusChartProps {
  data?: DeviceStatusData[];
}

const DEFAULT_DATA: DeviceStatusData[] = [
  { name: 'Active', value: 0, color: '#22c55e' },
  { name: 'Offline', value: 0, color: '#ef4444' },
  { name: 'Pending', value: 0, color: '#f59e0b' },
  { name: 'Maintenance', value: 0, color: '#6b7280' },
];

export function DeviceStatusChart({ data = DEFAULT_DATA }: DeviceStatusChartProps) {
  const t = useTranslations('dashboard');

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{t('deviceStatus')}</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={250}>
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={90}
              paddingAngle={2}
              dataKey="value"
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
