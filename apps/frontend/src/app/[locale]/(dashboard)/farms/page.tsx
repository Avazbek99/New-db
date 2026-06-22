'use client';

import { useTranslations } from 'next-intl';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/common/data-table';

interface Farm {
  id: string;
  name: string;
  area: number;
  cropType: string;
  waterSource: string;
  owner: string;
  [key: string]: unknown;
}

export default function FarmsPage() {
  const t = useTranslations('farms');

  const columns = [
    { key: 'name', header: t('farmName'), sortable: true },
    { key: 'area', header: t('area'), sortable: true },
    { key: 'cropType', header: t('cropType'), sortable: true },
    { key: 'waterSource', header: t('waterSource') },
    { key: 'owner', header: t('owner') },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('title')}</h1>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          {t('addFarm')}
        </Button>
      </div>

      <DataTable<Farm>
        data={[]}
        columns={columns}
        searchPlaceholder={`${t('farmName')}...`}
        searchKey="name"
        pageSize={10}
      />
    </div>
  );
}
