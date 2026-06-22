'use client';

import { useTranslations } from 'next-intl';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { DataTable } from '@/components/common/data-table';

interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  status: 'active' | 'inactive';
  [key: string]: unknown;
}

export default function UsersPage() {
  const t = useTranslations('nav');

  const columns = [
    {
      key: 'firstName',
      header: 'Name',
      render: (user: User) => `${user.firstName} ${user.lastName}`,
      sortable: true,
    },
    { key: 'email', header: 'Email', sortable: true },
    {
      key: 'role',
      header: 'Role',
      render: (user: User) => (
        <Badge variant="secondary">{user.role}</Badge>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (user: User) => (
        <Badge variant={user.status === 'active' ? 'default' : 'outline'}>
          {user.status}
        </Badge>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('users')}</h1>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          Add User
        </Button>
      </div>

      <DataTable<User>
        data={[]}
        columns={columns}
        searchPlaceholder="Search users..."
        searchKey="email"
        pageSize={10}
      />
    </div>
  );
}
