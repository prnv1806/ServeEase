import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { AlertTriangle, Calendar, Clock, MapPin, MessageCircle, Navigation, Star } from 'lucide-react';
import axiosClient, { getApiErrorMessage } from '../../api/axiosClient.js';
import { useAuth } from '../../context/AuthContext.jsx';
import TransitionWrapper from '../../components/TransitionWrapper.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import BookingTimeline from '../../components/BookingTimeline.jsx';
import BookingChatModal from '../../components/BookingChatModal.jsx';
import LiveTrackingModal from '../../components/LiveTrackingModal.jsx';
import Avatar from '../../components/ui/Avatar.jsx';
import Button from '../../components/ui/Button.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import { Dialog, DialogContent, SheetContent } from '../../components/ui/Dialog.jsx';
import { BookingCardSkeleton, TableSkeleton } from '../../components/ui/Skeletons.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import ErrorBanner from '../../components/ErrorBanner.jsx';

const cancelSchema = z.object({
  reason: z.string().trim().min(5, 'Reason must be at least 5 characters.').max(500),
});

export default function ProviderDashboardPage() {
  const { user, refreshMe } = useAuth();
  const queryClient = useQueryClient();

  const [cancelTarget, setCancelTarget] = useState(null);
  const [timelineBookingId, setTimelineBookingId] = useState(null);
  const [chatTarget, setChatTarget] = useState(null);
  const [trackTarget, setTrackTarget] = useState(null);

  const { data: bookings = [], isLoading, error } = useQuery({
    queryKey: ['provider-bookings'],
    queryFn: async () => {
      await refreshMe();
      const res = await axiosClient.get('/bookings', { params: { limit: 50 } });
      return res.data.data || [];
    },
  });

  const { data: timelineBooking, isLoading: timelineLoading } = useQuery({
    queryKey: ['booking-detail', timelineBookingId],
    enabled: Boolean(timelineBookingId),
    queryFn: async () => (await axiosClient.get(`/bookings/${timelineBookingId}`)).data.data,
  });

  const statusMutation = useMutation({
    mutationFn: ({ bookingId, status, reason }) =>
      axiosClient.patch(`/bookings/${bookingId}/status`, { status, reason }),
    onSuccess: (_, vars) => {
      toast.success(`Booking marked as ${vars.status.replace(/_/g, ' ')}.`);
      window.dispatchEvent(new Event('serveease:notifications-refresh'));
      queryClient.invalidateQueries({ queryKey: ['provider-bookings'] });
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, 'Failed to update booking status.'));
      queryClient.invalidateQueries({ queryKey: ['provider-bookings'] });
    },
  });

  const cancelForm = useForm({
    resolver: zodResolver(cancelSchema),
    defaultValues: { reason: '' },
  });

  const profile = user?.providerProfile;
  const requested = useMemo(() => bookings.filter((b) => b.status === 'REQUESTED'), [bookings]);
  const active = useMemo(
    () => bookings.filter((b) => ['ACCEPTED', 'IN_PROGRESS'].includes(b.status)),
    [bookings]
  );
  const completedCount = useMemo(
    () => bookings.filter((b) => b.status === 'COMPLETED').length,
    [bookings]
  );

  const requestColumns = useMemo(
    () => [
      {
        accessorKey: 'customer.name',
        header: 'Customer',
        cell: ({ row }) => (
          <div className="flex items-center gap-2.5">
            <Avatar name={row.original.customer?.name} size="sm" />
            <div>
              <p className="font-semibold text-[#292524] dark:text-[#FAFAF9]">
                {row.original.customer?.name}
              </p>
              <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">{row.original.customer?.phone}</p>
            </div>
          </div>
        ),
      },
      {
        accessorKey: 'service.title',
        header: 'Service',
        cell: ({ row }) => (
          <div>
            <p className="font-medium text-[#292524] dark:text-[#FAFAF9]">
              {row.original.service?.title}
            </p>
            <p className="text-xs text-[#57534E] dark:text-[#A8A29E] truncate max-w-[200px]">
              {row.original.serviceAddress}
            </p>
          </div>
        ),
      },
      {
        id: 'slot',
        header: 'Scheduled Slot',
        accessorFn: (r) => `${r.slot?.slotDate} ${r.slot?.startTime}`,
        cell: ({ row }) => (
          <span className="text-xs font-medium whitespace-nowrap">
            {row.original.slot?.slotDate} • {row.original.slot?.startTime}–{row.original.slot?.endTime}
          </span>
        ),
      },
      {
        accessorKey: 'priceSnapshot',
        header: 'Price',
        cell: ({ row }) => (
          <span className="font-bold text-[#292524] dark:text-[#FAFAF9]">
            ₹{Number(row.original.priceSnapshot)}
          </span>
        ),
      },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              disabled={statusMutation.isPending}
              onClick={() => statusMutation.mutate({ bookingId: row.original.id, status: 'ACCEPTED' })}
            >
              Accept
            </Button>
            <Button
              size="sm"
              variant="dangerOutline"
              disabled={statusMutation.isPending}
              onClick={() => statusMutation.mutate({ bookingId: row.original.id, status: 'REJECTED' })}
            >
              Reject
            </Button>
          </div>
        ),
      },
    ],
    [statusMutation]
  );

  const onCancelSubmit = async (values) => {
    await statusMutation.mutateAsync({
      bookingId: cancelTarget.id,
      status: 'CANCELLED',
      reason: values.reason,
    });
    setCancelTarget(null);
    cancelForm.reset();
  };

  return (
    <TransitionWrapper className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#292524] dark:text-[#FAFAF9]">Provider Dashboard</h1>
          <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1">
            Manage incoming requests, active jobs, and your service schedule.
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link to="/provider/services">Manage Services</Link>
          </Button>
          <Button asChild>
            <Link to="/provider/availability">Manage Slots</Link>
          </Button>
        </div>
      </div>

      {profile?.approvalStatus === 'PENDING' && (
        <div className="flex items-start gap-3 rounded-xl border border-[#FDE68A] dark:border-[#78350F] bg-[#FEF3C7] dark:bg-[#451A03] p-4 text-[#92400E] dark:text-[#FCD34D]">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <h2 className="font-semibold text-sm">Pending Admin Approval</h2>
            <p className="text-xs mt-0.5 opacity-90">
              Your profile will appear in customer search and you can accept bookings once an Admin approves your account.
            </p>
          </div>
        </div>
      )}

      {profile?.approvalStatus === 'REJECTED' && (
        <div className="flex items-start gap-3 rounded-xl border border-[#FECACA] dark:border-[#7F1D1D] bg-[#FEE2E2] dark:bg-[#450A0A] p-4 text-[#991B1B] dark:text-[#FCA5A5]">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <h2 className="font-semibold text-sm">Application Rejected</h2>
            <p className="text-xs mt-0.5 opacity-90">
              {profile.approvalNote || 'Please update your profile details and contact support.'}
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Incoming Requests', value: requested.length },
          { label: 'Active Jobs', value: active.length },
          { label: 'Completed Jobs', value: completedCount },
          {
            label: 'Average Rating',
            value: `${Number(profile?.averageRating || 0).toFixed(1)} ★ (${profile?.totalReviews || 0})`,
          },
        ].map((kpi) => (
          <div key={kpi.label} className="glass-card rounded-xl p-5">
            <p className="text-xs font-medium text-[#57534E] dark:text-[#A8A29E]">{kpi.label}</p>
            <p className="text-2xl font-bold text-[#292524] dark:text-[#FAFAF9] mt-1">{kpi.value}</p>
          </div>
        ))}
      </div>

      {error && <ErrorBanner message={getApiErrorMessage(error, 'Failed to load bookings.')} />}

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-[#292524] dark:text-[#FAFAF9]">
          Incoming Requests ({requested.length})
        </h2>
        {isLoading ? (
          <TableSkeleton rows={3} cols={5} />
        ) : (
          <DataTable
            data={requested}
            columns={requestColumns}
            emptyState={
              <EmptyState
                icon={Calendar}
                title="No pending booking requests"
                description="New booking requests from customers will appear here for you to accept or reject."
              />
            }
            mobileCardRenderer={(b) => (
              <div className="space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-bold text-[#292524] dark:text-[#FAFAF9]">{b.service?.title}</p>
                    <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">{b.customer?.name}</p>
                  </div>
                  <span className="font-bold text-sm">₹{Number(b.priceSnapshot)}</span>
                </div>
                <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
                  {b.slot?.slotDate} • {b.slot?.startTime}–{b.slot?.endTime}
                </p>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    className="flex-1"
                    onClick={() => statusMutation.mutate({ bookingId: b.id, status: 'ACCEPTED' })}
                  >
                    Accept
                  </Button>
                  <Button
                    size="sm"
                    variant="dangerOutline"
                    className="flex-1"
                    onClick={() => statusMutation.mutate({ bookingId: b.id, status: 'REJECTED' })}
                  >
                    Reject
                  </Button>
                </div>
              </div>
            )}
          />
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-[#292524] dark:text-[#FAFAF9]">
          Active Jobs ({active.length})
        </h2>
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2].map((i) => (
              <BookingCardSkeleton key={i} />
            ))}
          </div>
        ) : active.length === 0 ? (
          <p className="text-sm text-[#57534E] dark:text-[#A8A29E]">No active jobs right now.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {active.map((b) => (
              <div key={b.id} className="glass-card rounded-xl p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-[#292524] dark:text-[#FAFAF9]">{b.service?.title}</h3>
                    <p className="text-sm text-[#57534E] dark:text-[#A8A29E]">
                      Customer: {b.customer?.name} ({b.customer?.phone})
                    </p>
                  </div>
                  <StatusBadge status={b.status} />
                </div>

                <div className="text-xs text-[#57534E] dark:text-[#A8A29E] bg-[#FFFBEB] dark:bg-[#1C1917] rounded-lg p-3 space-y-1.5 border border-[#E7E5E4] dark:border-[#44403C]">
                  <div className="flex items-center gap-4">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {b.slot?.slotDate}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {b.slot?.startTime} – {b.slot?.endTime}
                    </span>
                  </div>
                  <div className="flex items-start gap-1">
                    <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                    <span>{b.serviceAddress}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  <span className="text-sm font-bold text-[#292524] dark:text-[#FAFAF9]">
                    ₹{Number(b.priceSnapshot)}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="outline" onClick={() => setTimelineBookingId(b.id)}>
                      Timeline
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => setChatTarget(b)}>
                      <MessageCircle className="w-3.5 h-3.5" />
                      Chat
                    </Button>
                    <Button size="sm" onClick={() => setTrackTarget(b)}>
                      <Navigation className="w-3.5 h-3.5" />
                      Start Live Sharing
                    </Button>
                    {b.status === 'ACCEPTED' && (
                      <>
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={statusMutation.isPending}
                          onClick={() => statusMutation.mutate({ bookingId: b.id, status: 'IN_PROGRESS' })}
                        >
                          Start Work
                        </Button>
                        <Button
                          size="sm"
                          variant="dangerOutline"
                          onClick={() => {
                            cancelForm.reset();
                            setCancelTarget(b);
                          }}
                        >
                          Cancel
                        </Button>
                      </>
                    )}
                    {b.status === 'IN_PROGRESS' && (
                      <Button
                        size="sm"
                        className="bg-[#065F46] hover:bg-[#064E3B] text-white"
                        disabled={statusMutation.isPending}
                        onClick={() => statusMutation.mutate({ bookingId: b.id, status: 'COMPLETED' })}
                      >
                        Complete Work
                      </Button>
                    )}
                  </div>
                </div>

                {b.review && (
                  <div className="pt-2 border-t border-[#E7E5E4] dark:border-[#44403C] text-xs flex items-center gap-1.5">
                    <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B] dark:fill-[#FBBF24] dark:text-[#FBBF24]" />
                    <span className="font-semibold">{b.review.rating}/5</span>
                    <span>— &ldquo;{b.review.comment}&rdquo;</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <Dialog open={Boolean(cancelTarget)} onOpenChange={(o) => !o && setCancelTarget(null)}>
        <DialogContent
          size="sm"
          title="Cancel Accepted Booking"
          description="Provide a clear reason (minimum 5 characters) to notify the customer."
        >
          <form onSubmit={cancelForm.handleSubmit(onCancelSubmit)} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-[#292524] dark:text-[#FAFAF9] mb-1">
                Cancellation Reason
              </label>
              <textarea
                rows={3}
                {...cancelForm.register('reason')}
                placeholder="Explain why you need to cancel..."
                className="w-full px-3 py-2 rounded-lg border border-[#E7E5E4] dark:border-[#44403C] text-sm bg-white dark:bg-[#1C1917] text-[#292524] dark:text-[#FAFAF9]"
              />
              {cancelForm.formState.errors.reason && (
                <p className="text-xs text-[#991B1B] dark:text-[#FCA5A5] mt-1">
                  {cancelForm.formState.errors.reason.message}
                </p>
              )}
            </div>
            <Button type="submit" variant="danger" loading={cancelForm.formState.isSubmitting} className="w-full">
              Confirm Cancellation
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(timelineBookingId)} onOpenChange={(o) => !o && setTimelineBookingId(null)}>
        <SheetContent side="right" title="Job Status Timeline" description="Full booking history">
          {timelineLoading ? (
            <BookingCardSkeleton />
          ) : (
            <BookingTimeline history={timelineBooking?.statusHistory || []} />
          )}
        </SheetContent>
      </Dialog>

      <BookingChatModal
        open={Boolean(chatTarget)}
        onOpenChange={(o) => !o && setChatTarget(null)}
        booking={chatTarget}
      />

      <LiveTrackingModal
        open={Boolean(trackTarget)}
        onOpenChange={(o) => !o && setTrackTarget(null)}
        booking={trackTarget}
        mode="provider"
      />
    </TransitionWrapper>
  );
}
