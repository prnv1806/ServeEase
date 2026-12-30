import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Users } from 'lucide-react';
import axiosClient, { getApiErrorMessage } from '../../api/axiosClient.js';
import TransitionWrapper from '../../components/TransitionWrapper.jsx';
import Avatar from '../../components/ui/Avatar.jsx';
import Button from '../../components/ui/Button.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import { TableSkeleton } from '../../components/ui/Skeletons.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import ErrorBanner from '../../components/ErrorBanner.jsx';

export default function AdminUsersPage() {
  const queryClient = useQueryClient();
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  const { data, isLoading, error } = useQuery({
    queryKey: ['admin-users', roleFilter, page],
    queryFn: async () => {
      const params = { page, limit: 15 };
      if (roleFilter !== 'ALL') params.role = roleFilter;
      const res = await axiosClient.get('/admin/users', { params });
      return {
        items: res.data.data || [],
        meta: res.data.meta || { page: 1, totalPages: 1, total: 0 },
      };
    },
  });

  const toggleMutation = useMutation({
    mutationFn: (u) => axiosClient.patch(`/admin/users/${u.id}/status`, { isActive: !u.isActive }),
    onSuccess: () => {
      toast.success('User status updated.');
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Could not update user status.')),
  });

  const users = data?.items || [];
  const meta = data?.meta || { page: 1, totalPages: 1, total: 0 };

  const columns = useMemo(
    () => [
      {
        accessorKey: 'name',
        header: 'User',
        cell: ({ row }) => (
          <div className="flex items-center gap-2.5">
            <Avatar name={row.original.name} size="sm" />
            <div>
              <p className="font-semibold text-[#292524] dark:text-[#FAFAF9]">{row.original.name}</p>
              <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">{row.original.email}</p>
            </div>
          </div>
        ),
      },
      {
        accessorKey: 'phone',
        header: 'Phone',
      },
      {
        accessorKey: 'role',
        header: 'Role',
        cell: ({ row }) => (
          <span className="px-2.5 py-0.5 rounded-full bg-[#FEF3C7] dark:bg-[#3F3A36] text-[#92400E] dark:text-[#FCD34D] text-xs font-semibold">
            {row.original.role}
          </span>
        ),
      },
      {
        accessorKey: 'isActive',
        header: 'Status',
        cell: ({ row }) => (
          <span
            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
              row.original.isActive
                ? 'bg-[#D1FAE5] dark:bg-[#064E3B] text-[#065F46] dark:text-[#6EE7B7]'
                : 'bg-[#FEE2E2] dark:bg-[#450A0A] text-[#991B1B] dark:text-[#FCA5A5]'
            }`}
          >
            {row.original.isActive ? 'Active' : 'Suspended'}
          </span>
        ),
      },
      {
        id: 'actions',
        header: 'Action',
        enableSorting: false,
        cell: ({ row }) =>
          row.original.role !== 'ADMIN' && (
            <Button
              size="sm"
              variant={row.original.isActive ? 'dangerOutline' : 'outline'}
              onClick={() => toggleMutation.mutate(row.original)}
            >
              {row.original.isActive ? 'Suspend' : 'Activate'}
            </Button>
          ),
      },
    ],
    [toggleMutation]
  );

  return (
    <TransitionWrapper className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#292524] dark:text-[#FAFAF9]">User Management</h1>
          <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1">
            Inspect user accounts and activate or suspend platform access.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {['ALL', 'CUSTOMER', 'PROVIDER', 'ADMIN'].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => {
                setRoleFilter(r);
                setPage(1);
              }}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
                roleFilter === r
                  ? 'bg-[#C2410C] text-white border-[#C2410C]'
                  : 'bg-white dark:bg-[#292524] text-[#57534E] dark:text-[#A8A29E] border-[#E7E5E4] dark:border-[#44403C]'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {error && <ErrorBanner message={getApiErrorMessage(error, 'Failed to load users.')} />}

      {isLoading ? (
        <TableSkeleton rows={5} cols={5} />
      ) : (
        <DataTable
          data={users}
          columns={columns}
          pagination={{ ...meta, onPageChange: setPage }}
          emptyState={
            <EmptyState icon={Users} title="No users found" description="No accounts match this role filter." />
          }
          mobileCardRenderer={(u) => (
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-bold">{u.name}</p>
                <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
                  {u.email} • {u.role}
                </p>
              </div>
              {u.role !== 'ADMIN' && (
                <Button size="sm" variant="outline" onClick={() => toggleMutation.mutate(u)}>
                  {u.isActive ? 'Suspend' : 'Activate'}
                </Button>
              )}
            </div>
          )}
        />
      )}
    </TransitionWrapper>
  );
}
