'use client';

import { useTranslations } from 'next-intl';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { DataTable } from '@/components/common/data-table';

interface Device {
  id: string;
  name: string;
  type: string;
  status: 'active' | 'offline' | 'pending' | 'maintenance';
  battery: number;
  lastSeen: string;
  [key: string]: unknown;
}

const statusVariant: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  active: 'default',
  offline: 'destructive',
  pending: 'outline',
  maintenance: 'secondary',
};

export default function DevicesPage() {
  const t = useTranslations('devices');

  const columns = [
    { key: 'name', header: t('deviceName'), sortable: true },
    { key: 'type', header: t('deviceType'), sortable: true },
    {
      key: 'status',
      header: 'Status',
      render: (device: Device) => (
        <Badge variant={statusVariant[device.status]}>
          {t(`status.${device.status}` as any)}
        </Badge>
      ),
    },
    {
      key: 'battery',
      header: t('battery'),
      render: (device: Device) => `${device.battery}%`,
    },
    { key: 'lastSeen', header: t('lastSeen'), sortable: true },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('title')}</h1>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          {t('addDevice')}
        </Button>
      </div>

      <DataTable<Device>
        data={[]}
        columns={columns}
        searchPlaceholder={`${t('deviceName')}...`}
        searchKey="name"
        pageSize={10}
      />
    </div>
  );
}
