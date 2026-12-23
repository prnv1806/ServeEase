import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { MessageSquareWarning } from 'lucide-react';
import axiosClient, { getApiErrorMessage } from '../../api/axiosClient.js';
import TransitionWrapper from '../../components/TransitionWrapper.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import Button from '../../components/ui/Button.jsx';
import { Dialog, DialogContent } from '../../components/ui/Dialog.jsx';
import { BookingCardSkeleton } from '../../components/ui/Skeletons.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import ErrorBanner from '../../components/ErrorBanner.jsx';

const resolutionSchema = z.object({
  adminResolution: z.string().trim().min(5, 'Resolution note must be at least 5 characters.').max(1000),
});

const COLUMNS = [
  { key: 'OPEN', label: 'Open', border: 'border-[#991B1B] dark:border-[#FCA5A5]' },
  { key: 'IN_REVIEW', label: 'In Review', border: 'border-[#F59E0B] dark:border-[#FBBF24]' },
  { key: 'RESOLVED', label: 'Resolved', border: 'border-[#065F46] dark:border-[#6EE7B7]' },
];

export default function AdminComplaintsPage() {
  const queryClient = useQueryClient();
  const [resolveTarget, setResolveTarget] = useState(null);

  const { data: complaints = [], isLoading, error } = useQuery({
    queryKey: ['admin-complaints'],
    queryFn: async () => (await axiosClient.get('/admin/complaints', { params: { limit: 50 } })).data.data || [],
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, status, adminResolution }) =>
      axiosClient.patch(`/admin/complaints/${id}`, { status, adminResolution }),
    onSuccess: (_, vars) => {
      toast.success(`Complaint moved to ${vars.status.replace(/_/g, ' ')}.`);
      setResolveTarget(null);
      queryClient.invalidateQueries({ queryKey: ['admin-complaints'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Failed to update complaint.')),
  });

  const form = useForm({
    resolver: zodResolver(resolutionSchema),
    defaultValues: { adminResolution: '' },
  });

  const onResolveSubmit = (values) => {
    updateMutation.mutate({
      id: resolveTarget.id,
      status: 'RESOLVED',
      adminResolution: values.adminResolution,
    });
  };

  return (
    <TransitionWrapper className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#292524] dark:text-[#FAFAF9]">Complaints Kanban</h1>
        <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1">
          Triage customer reports from Open through In Review to Resolved.
        </p>
      </div>

      {error && <ErrorBanner message={getApiErrorMessage(error, 'Failed to load complaints.')} />}

      {isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <BookingCardSkeleton key={i} />
          ))}
        </div>
      ) : complaints.length === 0 ? (
        <EmptyState
          icon={MessageSquareWarning}
          title="No complaints filed"
          description="Customer complaints will appear in the Kanban board for triage."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
          {COLUMNS.map((col) => {
            const items = complaints.filter((c) => c.status === col.key);
            return (
              <div
                key={col.key}
                className={`glass-card rounded-2xl p-4 space-y-3 border-t-4 ${col.border}`}
              >
                <div className="flex items-center justify-between px-1">
                  <h2 className="text-sm font-bold text-[#292524] dark:text-[#FAFAF9]">{col.label}</h2>
                  <span className="px-2 py-0.5 rounded-full bg-[#FEF3C7] dark:bg-[#3F3A36] text-[#92400E] dark:text-[#FCD34D] text-xs font-bold">
                    {items.length}
                  </span>
                </div>

                {items.length === 0 ? (
                  <p className="text-xs text-[#57534E] dark:text-[#A8A29E] text-center py-6">
                    No items in {col.label}
                  </p>
                ) : (
                  <div className="space-y-3">
                    {items.map((c) => (
                      <div
                        key={c.id}
                        className="rounded-xl bg-[#FFFBEB] dark:bg-[#1C1917] border border-[#E7E5E4] dark:border-[#44403C] p-4 space-y-2.5 shadow-sm"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-semibold text-sm text-[#292524] dark:text-[#FAFAF9]">
                            {c.subject}
                          </h3>
                          <StatusBadge status={c.status} />
                        </div>
                        <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
                          {c.customer?.name} • {c.booking?.service?.title} ({c.booking?.provider?.user?.name})
                        </p>
                        <p className="text-xs text-[#292524] dark:text-[#FAFAF9] leading-relaxed">
                          {c.description}
                        </p>
                        {c.adminResolution && (
                          <div className="rounded-lg bg-[#D1FAE5] dark:bg-[#064E3B] p-2.5 text-xs text-[#065F46] dark:text-[#6EE7B7]">
                            <span className="font-semibold">Resolution: </span>
                            {c.adminResolution}
                          </div>
                        )}
                        <div className="flex flex-wrap gap-2 pt-1">
                          {c.status === 'OPEN' && (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={updateMutation.isPending}
                              onClick={() => updateMutation.mutate({ id: c.id, status: 'IN_REVIEW' })}
                            >
                              Move to In Review
                            </Button>
                          )}
                          {c.status !== 'RESOLVED' && (
                            <Button
                              size="sm"
                              onClick={() => {
                                form.reset({ adminResolution: c.adminResolution || '' });
                                setResolveTarget(c);
                              }}
                            >
                              Resolve
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Dialog open={Boolean(resolveTarget)} onOpenChange={(o) => !o && setResolveTarget(null)}>
        <DialogContent
          size="md"
          title="Resolve Complaint"
          description={resolveTarget?.subject}
        >
          <form onSubmit={form.handleSubmit(onResolveSubmit)} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-[#292524] dark:text-[#FAFAF9] mb-1">
                Admin Resolution Note
              </label>
              <textarea
                rows={4}
                {...form.register('adminResolution')}
                placeholder="Describe how the issue was resolved for the customer..."
                className="w-full px-3 py-2 rounded-lg border border-[#E7E5E4] dark:border-[#44403C] text-sm bg-white dark:bg-[#1C1917] text-[#292524] dark:text-[#FAFAF9]"
              />
              {form.formState.errors.adminResolution && (
                <p className="text-xs text-[#991B1B] dark:text-[#FCA5A5] mt-1">
                  {form.formState.errors.adminResolution.message}
                </p>
              )}
            </div>
            <Button type="submit" loading={updateMutation.isPending} className="w-full">
              Mark Resolved &amp; Notify Customer
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </TransitionWrapper>
  );
}
