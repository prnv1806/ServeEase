import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { CalendarCheck, Download } from 'lucide-react';
import axiosClient, { getApiErrorMessage } from '../../api/axiosClient.js';
import TransitionWrapper from '../../components/TransitionWrapper.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import Button from '../../components/ui/Button.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import { TableSkeleton } from '../../components/ui/Skeletons.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import ErrorBanner from '../../components/ErrorBanner.jsx';

export default function AdminBookingsPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  const { data, isLoading, error } = useQuery({
    queryKey: ['admin-bookings', statusFilter, page],
    queryFn: async () => {
      const params = { page, limit: 15 };
      if (statusFilter !== 'ALL') params.status = statusFilter;
      const res = await axiosClient.get('/admin/bookings', { params });
      return {
        items: res.data.data || [],
        meta: res.data.meta || { page: 1, totalPages: 1, total: 0 },
      };
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (bookingId) =>
      axiosClient.patch(`/bookings/${bookingId}/status`, {
        status: 'CANCELLED',
        reason: 'Cancelled by platform admin',
      }),
    onSuccess: () => {
      toast.success('Booking cancelled by admin.');
      queryClient.invalidateQueries({ queryKey: ['admin-bookings'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Could not cancel booking.')),
  });

  const bookings = data?.items || [];
  const meta = data?.meta || { page: 1, totalPages: 1, total: 0 };

  const exportCsv = () => {
    if (!bookings.length) {
      toast.info('No bookings to export.');
      return;
    }
    const headers = ['ID', 'Service', 'Customer', 'Provider', 'Price', 'Status', 'CreatedAt'];
    const rows = bookings.map((b) => [
      b.id,
      `"${(b.service?.title || '').replace(/"/g, '""')}"`,
      `"${(b.customer?.name || '').replace(/"/g, '""')}"`,
      `"${(b.provider?.user?.name || '').replace(/"/g, '""')}"`,
      Number(b.priceSnapshot),
      b.status,
      b.createdAt,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `serveease-bookings-${statusFilter.toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Bookings exported as CSV.');
  };

  const columns = useMemo(
    () => [
      {
        accessorKey: 'service.title',
        header: 'Service',
        cell: ({ row }) => <span className="font-semibold">{row.original.service?.title}</span>,
      },
      {
        accessorKey: 'customer.name',
        header: 'Customer',
      },
      {
        accessorKey: 'provider.user.name',
        header: 'Provider',
      },
      {
        accessorKey: 'priceSnapshot',
        header: 'Price',
        cell: ({ row }) => <span className="font-bold">₹{Number(row.original.priceSnapshot)}</span>,
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        id: 'actions',
        header: 'Action',
        enableSorting: false,
        cell: ({ row }) =>
          ['REQUESTED', 'ACCEPTED'].includes(row.original.status) && (
            <Button
              size="sm"
              variant="dangerOutline"
              onClick={() => cancelMutation.mutate(row.original.id)}
            >
              Cancel
            </Button>
          ),
      },
    ],
    [cancelMutation]
  );

  return (
    <TransitionWrapper className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#292524] dark:text-[#FAFAF9]">All Bookings</h1>
          <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1">
            Monitor bookings across the platform and export reports.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter bookings by status"
            className="px-3 py-2 rounded-lg border border-[#E7E5E4] dark:border-[#44403C] text-sm bg-white dark:bg-[#1C1917] text-[#292524] dark:text-[#FAFAF9]"
          >
            {['ALL', 'REQUESTED', 'ACCEPTED', 'IN_PROGRESS', 'COMPLETED', 'REJECTED', 'CANCELLED'].map((s) => (
              <option key={s} value={s}>
                {s.replace(/_/g, ' ')}
              </option>
            ))}
          </select>
          <Button variant="outline" size="sm" onClick={exportCsv}>
            <Download className="w-4 h-4" />
            Export CSV
          </Button>
        </div>
      </div>

      {error && <ErrorBanner message={getApiErrorMessage(error, 'Failed to load bookings.')} />}

      {isLoading ? (
        <TableSkeleton rows={5} cols={6} />
      ) : (
        <DataTable
          data={bookings}
          columns={columns}
          pagination={{ ...meta, onPageChange: setPage }}
          emptyState={
            <EmptyState
              icon={CalendarCheck}
              title="No bookings found"
              description="No bookings match the selected status filter."
            />
          }
          mobileCardRenderer={(b) => (
            <div className="space-y-2">
              <div className="flex justify-between">
                <p className="font-bold">{b.service?.title}</p>
                <StatusBadge status={b.status} />
              </div>
              <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
                {b.customer?.name} &rarr; {b.provider?.user?.name} • ₹{Number(b.priceSnapshot)}
              </p>
            </div>
          )}
        />
      )}
    </TransitionWrapper>
  );
}
