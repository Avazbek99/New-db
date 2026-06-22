'use client';

import { useTranslations } from 'next-intl';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DataTable } from '@/components/common/data-table';
import { MapPin } from 'lucide-react';

interface Region {
  id: string;
  name: string;
  districts: number;
  farms: number;
  [key: string]: unknown;
}

export default function RegionsPage() {
  const t = useTranslations('regions');

  const columns = [
    { key: 'name', header: t('region'), sortable: true },
    { key: 'districts', header: t('district'), sortable: true },
    { key: 'farms', header: 'Farms', sortable: true },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('title')}</h1>
      </div>

      <DataTable<Region>
        data={[]}
        columns={columns}
        searchPlaceholder={`${t('region')}...`}
        searchKey="name"
        pageSize={10}
      />
    </div>
  );
}
