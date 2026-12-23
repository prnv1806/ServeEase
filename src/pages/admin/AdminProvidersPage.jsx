import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Check, Eye, UserCheck, X } from 'lucide-react';
import axiosClient, { getApiErrorMessage } from '../../api/axiosClient.js';
import TransitionWrapper from '../../components/TransitionWrapper.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import Avatar from '../../components/ui/Avatar.jsx';
import Button from '../../components/ui/Button.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import { Dialog, SheetContent } from '../../components/ui/Dialog.jsx';
import { TableSkeleton } from '../../components/ui/Skeletons.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import ErrorBanner from '../../components/ErrorBanner.jsx';

export default function AdminProvidersPage() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState('ALL');
  const [rowSelection, setRowSelection] = useState({});
  const [selectedProvider, setSelectedProvider] = useState(null);
  const [noteInput, setNoteInput] = useState('');

  const { data: providers = [], isLoading, error } = useQuery({
    queryKey: ['admin-providers', filter],
    queryFn: async () => {
      const params = { limit: 50 };
      if (filter !== 'ALL') params.approval_status = filter;
      const res = await axiosClient.get('/admin/providers', { params });
      return res.data.data || [];
    },
  });

  const decisionMutation = useMutation({
    mutationFn: ({ id, approvalStatus, approvalNote }) =>
      axiosClient.patch(`/admin/providers/${id}/approval`, { approvalStatus, approvalNote }),
    onSuccess: (_, vars) => {
      toast.success(`Provider ${vars.approvalStatus.toLowerCase()}.`);
      setSelectedProvider(null);
      setNoteInput('');
      queryClient.invalidateQueries({ queryKey: ['admin-providers'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Failed to update approval.')),
  });

  const selectedIndices = Object.keys(rowSelection).filter((k) => rowSelection[k]);
  const handleBulkApprove = async () => {
    const targets = selectedIndices
      .map((idx) => providers[Number(idx)])
      .filter((p) => p && p.approvalStatus !== 'APPROVED');
    for (const p of targets) {
      await decisionMutation.mutateAsync({ id: p.id, approvalStatus: 'APPROVED' });
    }
    setRowSelection({});
  };

  const columns = useMemo(
    () => [
      {
        accessorKey: 'user.name',
        header: 'Provider',
        cell: ({ row }) => (
          <div className="flex items-center gap-2.5">
            <Avatar name={row.original.user?.name} size="sm" />
            <div>
              <p className="font-semibold text-[#292524] dark:text-[#FAFAF9]">
                {row.original.user?.name}
              </p>
              <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">{row.original.user?.email}</p>
            </div>
          </div>
        ),
      },
      {
        accessorKey: 'experienceYears',
        header: 'Experience',
        cell: ({ row }) => <span>{row.original.experienceYears} yrs</span>,
      },
      {
        id: 'areas',
        header: 'Service Areas',
        cell: ({ row }) => (
          <span className="text-xs text-[#57534E] dark:text-[#A8A29E]">
            {(row.original.serviceAreas || []).join(', ') || '—'}
          </span>
        ),
      },
      {
        accessorKey: 'approvalStatus',
        header: 'Status',
        cell: ({ row }) => <StatusBadge status={row.original.approvalStatus} />,
      },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row }) => {
          const p = row.original;
          return (
            <div className="flex items-center gap-1.5">
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setNoteInput(p.approvalNote || '');
                  setSelectedProvider(p);
                }}
              >
                <Eye className="w-3.5 h-3.5" />
                Review
              </Button>
              {p.approvalStatus !== 'APPROVED' && (
                <Button
                  size="sm"
                  onClick={() => decisionMutation.mutate({ id: p.id, approvalStatus: 'APPROVED' })}
                >
                  <Check className="w-3.5 h-3.5" />
                </Button>
              )}
            </div>
          );
        },
      },
    ],
    [decisionMutation]
  );

  return (
    <TransitionWrapper className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#292524] dark:text-[#FAFAF9]">Provider Approvals</h1>
          <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1">
            Review provider applications before listing them publicly.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {['ALL', 'PENDING', 'APPROVED', 'REJECTED'].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                setFilter(s);
                setRowSelection({});
              }}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
                filter === s
                  ? 'bg-[#C2410C] text-white border-[#C2410C]'
                  : 'bg-white dark:bg-[#292524] text-[#57534E] dark:text-[#A8A29E] border-[#E7E5E4] dark:border-[#44403C]'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {error && <ErrorBanner message={getApiErrorMessage(error, 'Failed to load providers.')} />}

      {isLoading ? (
        <TableSkeleton rows={5} cols={5} />
      ) : (
        <DataTable
          data={providers}
          columns={columns}
          enableRowSelection
          rowSelection={rowSelection}
          onRowSelectionChange={setRowSelection}
          toolbarExtra={
            selectedIndices.length > 0 && (
              <Button size="sm" onClick={handleBulkApprove}>
                <Check className="w-3.5 h-3.5" />
                Approve Selected ({selectedIndices.length})
              </Button>
            )
          }
          emptyState={
            <EmptyState
              icon={UserCheck}
              title="No providers found"
              description="No provider profiles match the selected approval status filter."
            />
          }
          mobileCardRenderer={(p) => (
            <div className="space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-bold">{p.user?.name}</p>
                  <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">{p.user?.email}</p>
                </div>
                <StatusBadge status={p.approvalStatus} />
              </div>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setNoteInput(p.approvalNote || '');
                    setSelectedProvider(p);
                  }}
                >
                  Inspect &amp; Decide
                </Button>
              </div>
            </div>
          )}
        />
      )}

      <Dialog open={Boolean(selectedProvider)} onOpenChange={(o) => !o && setSelectedProvider(null)}>
        <SheetContent
          side="right"
          title={selectedProvider?.user?.name || 'Provider Application'}
          description={selectedProvider?.user?.email}
        >
          {selectedProvider && (
            <div className="space-y-4 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-[#57534E] dark:text-[#A8A29E]">Current Status</span>
                <StatusBadge status={selectedProvider.approvalStatus} />
              </div>
              <div className="rounded-xl bg-[#FFFBEB] dark:bg-[#1C1917] border border-[#E7E5E4] dark:border-[#44403C] p-3 space-y-1">
                <p className="text-xs font-semibold text-[#57534E] dark:text-[#A8A29E] uppercase">Bio</p>
                <p className="text-[#292524] dark:text-[#FAFAF9]">
                  {selectedProvider.bio || 'No bio provided yet.'}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-[#57534E] dark:text-[#A8A29E] uppercase mb-1">
                  Offered Services ({selectedProvider.services?.length || 0})
                </p>
                <ul className="space-y-1.5">
                  {(selectedProvider.services || []).map((s) => (
                    <li
                      key={s.id}
                      className="flex justify-between text-xs p-2 rounded-lg bg-[#FEF3C7]/50 dark:bg-[#3F3A36]"
                    >
                      <span>{s.title}</span>
                      <span className="font-bold">₹{Number(s.price)}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#57534E] dark:text-[#A8A29E] mb-1">
                  Approval / Rejection Note
                </label>
                <textarea
                  rows={3}
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Optional note sent to provider..."
                  className="w-full px-3 py-2 rounded-lg border border-[#E7E5E4] dark:border-[#44403C] text-sm bg-white dark:bg-[#1C1917] text-[#292524] dark:text-[#FAFAF9]"
                />
              </div>
              <div className="grid grid-cols-2 gap-2 pt-2">
                <Button
                  loading={decisionMutation.isPending}
                  onClick={() =>
                    decisionMutation.mutate({
                      id: selectedProvider.id,
                      approvalStatus: 'APPROVED',
                      approvalNote: noteInput.trim() || undefined,
                    })
                  }
                >
                  <Check className="w-4 h-4" />
                  Approve
                </Button>
                <Button
                  variant="dangerOutline"
                  loading={decisionMutation.isPending}
                  onClick={() =>
                    decisionMutation.mutate({
                      id: selectedProvider.id,
                      approvalStatus: 'REJECTED',
                      approvalNote: noteInput.trim() || undefined,
                    })
                  }
                >
                  <X className="w-4 h-4" />
                  Reject
                </Button>
              </div>
            </div>
          )}
        </SheetContent>
      </Dialog>
    </TransitionWrapper>
  );
}
