import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import {
  Calendar,
  CalendarCheck,
  Clock,
  MapPin,
  MessageCircle,
  MessageSquareWarning,
  Navigation,
  Star,
} from 'lucide-react';
import axiosClient, { getApiErrorMessage } from '../../api/axiosClient.js';
import TransitionWrapper from '../../components/TransitionWrapper.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import BookingTimeline from '../../components/BookingTimeline.jsx';
import BookingChatModal from '../../components/BookingChatModal.jsx';
import LiveTrackingModal from '../../components/LiveTrackingModal.jsx';
import Avatar from '../../components/ui/Avatar.jsx';
import Button from '../../components/ui/Button.jsx';
import { Dialog, DialogContent, SheetContent } from '../../components/ui/Dialog.jsx';
import { BookingCardSkeleton } from '../../components/ui/Skeletons.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import ErrorBanner from '../../components/ErrorBanner.jsx';

const TABS = ['UPCOMING', 'PAST', 'ALL', 'REQUESTED', 'ACCEPTED', 'IN_PROGRESS', 'COMPLETED'];

const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(3, 'Comment must be at least 3 characters.').max(1000),
});

const complaintSchema = z.object({
  subject: z.string().trim().min(3, 'Subject must be at least 3 characters.').max(150),
  description: z.string().trim().min(10, 'Description must be at least 10 characters.').max(1500),
});

export default function CustomerBookingsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState('ALL');
  const [timelineBookingId, setTimelineBookingId] = useState(null);
  const [reviewTarget, setReviewTarget] = useState(null);
  const [complaintTarget, setComplaintTarget] = useState(null);
  const [chatTarget, setChatTarget] = useState(null);
  const [trackTarget, setTrackTarget] = useState(null);

  const { data: bookings = [], isLoading, error } = useQuery({
    queryKey: ['customer-bookings'],
    queryFn: async () => {
      const res = await axiosClient.get('/bookings', { params: { limit: 50 } });
      return res.data.data || [];
    },
  });

  const { data: timelineBooking, isLoading: timelineLoading } = useQuery({
    queryKey: ['booking-detail', timelineBookingId],
    enabled: Boolean(timelineBookingId),
    queryFn: async () => {
      const res = await axiosClient.get(`/bookings/${timelineBookingId}`);
      return res.data.data;
    },
  });

  const cancelMutation = useMutation({
    mutationFn: async (bookingId) => {
      const res = await axiosClient.patch(`/bookings/${bookingId}/status`, {
        status: 'CANCELLED',
        reason: 'Cancelled by customer',
      });
      return res.data.data;
    },
    onMutate: async (bookingId) => {
      await queryClient.cancelQueries({ queryKey: ['customer-bookings'] });
      const previous = queryClient.getQueryData(['customer-bookings']);
      queryClient.setQueryData(['customer-bookings'], (old = []) =>
        old.map((b) => (b.id === bookingId ? { ...b, status: 'CANCELLED' } : b))
      );
      return { previous };
    },
    onError: (err, bookingId, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['customer-bookings'], context.previous);
      }
      toast.error(getApiErrorMessage(err, 'Could not cancel booking.'), {
        action: {
          label: 'Retry',
          onClick: () => cancelMutation.mutate(bookingId),
        },
      });
    },
    onSuccess: () => {
      toast.success('Booking cancelled.');
      window.dispatchEvent(new Event('serveease:notifications-refresh'));
      queryClient.invalidateQueries({ queryKey: ['customer-bookings'] });
    },
  });

  const reviewForm = useForm({
    resolver: zodResolver(reviewSchema),
    defaultValues: { rating: 5, comment: '' },
  });

  const complaintForm = useForm({
    resolver: zodResolver(complaintSchema),
    defaultValues: { subject: '', description: '' },
  });

  const submitReview = async (values) => {
    try {
      await axiosClient.post('/reviews', {
        bookingId: reviewTarget.id,
        rating: Number(values.rating),
        comment: values.comment,
      });
      toast.success('Review published! Thank you for your feedback.');
      setReviewTarget(null);
      reviewForm.reset({ rating: 5, comment: '' });
      queryClient.invalidateQueries({ queryKey: ['customer-bookings'] });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to submit review.'));
    }
  };

  const submitComplaint = async (values) => {
    try {
      await axiosClient.post('/complaints', {
        bookingId: complaintTarget.id,
        subject: values.subject,
        description: values.description,
      });
      toast.success('Complaint submitted. An admin will review it shortly.');
      setComplaintTarget(null);
      complaintForm.reset({ subject: '', description: '' });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to file complaint.'));
    }
  };

  const filteredBookings = React.useMemo(() => {
    if (activeTab === 'ALL') return bookings;
    if (activeTab === 'UPCOMING') {
      return bookings.filter((b) => ['REQUESTED', 'ACCEPTED', 'IN_PROGRESS'].includes(b.status));
    }
    if (activeTab === 'PAST') {
      return bookings.filter((b) => ['COMPLETED', 'CANCELLED', 'REJECTED'].includes(b.status));
    }
    return bookings.filter((b) => b.status === activeTab);
  }, [bookings, activeTab]);

  return (
    <TransitionWrapper className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#292524] dark:text-[#FAFAF9]">My Bookings</h1>
          <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1">
            Track live job statuses, inspect timelines, and review completed services.
          </p>
        </div>
        <Button onClick={() => navigate('/providers')}>Book New Service</Button>
      </div>

      {error && <ErrorBanner message={getApiErrorMessage(error, 'Failed to load bookings.')} />}

      <div className="flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
              activeTab === tab
                ? 'bg-[#C2410C] text-white border-[#C2410C] shadow-sm'
                : 'bg-white dark:bg-[#292524] text-[#57534E] dark:text-[#A8A29E] border-[#E7E5E4] dark:border-[#44403C] hover:bg-[#FEF3C7] dark:hover:bg-[#3F3A36]'
            }`}
          >
            {tab.replace(/_/g, ' ')}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <BookingCardSkeleton key={i} />
          ))}
        </div>
      ) : filteredBookings.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title="You haven't booked any services yet"
          description="Browse verified local electricians, plumbers, cleaners, and technicians to schedule your first slot."
          actionLabel="Browse services"
          onAction={() => navigate('/providers')}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredBookings.map((b) => (
            <div
              key={b.id}
              className="glass-card rounded-xl p-5 space-y-4 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar name={b.provider?.user?.name} size="md" />
                  <div className="min-w-0">
                    <span className="text-[11px] font-semibold uppercase text-[#C2410C] dark:text-[#FB923C]">
                      {b.service?.category?.name}
                    </span>
                    <h2 className="text-base font-bold text-[#292524] dark:text-[#FAFAF9] truncate">
                      {b.service?.title}
                    </h2>
                    <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
                      Provider: {b.provider?.user?.name}
                    </p>
                  </div>
                </div>
                <StatusBadge status={b.status} />
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs text-[#57534E] dark:text-[#A8A29E] bg-[#FFFBEB] dark:bg-[#1C1917] rounded-lg p-3 border border-[#E7E5E4] dark:border-[#44403C]">
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>{b.slot?.slotDate}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  <span>
                    {b.slot?.startTime} – {b.slot?.endTime}
                  </span>
                </div>
                <div className="col-span-2 flex items-start gap-1.5">
                  <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                  <span>{b.serviceAddress}</span>
                </div>
              </div>

              <div className="flex items-center justify-between text-sm">
                <span className="font-bold text-[#292524] dark:text-[#FAFAF9]">
                  ₹{Number(b.priceSnapshot)}
                </span>
                <span className="text-xs text-[#57534E] dark:text-[#A8A29E]">Pay after service</span>
              </div>

              <div className="pt-3 border-t border-[#E7E5E4] dark:border-[#44403C] flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={() => setTimelineBookingId(b.id)}>
                  View Timeline
                </Button>

                {['REQUESTED', 'ACCEPTED', 'IN_PROGRESS'].includes(b.status) && (
                  <Button variant="secondary" size="sm" onClick={() => setChatTarget(b)}>
                    <MessageCircle className="w-3.5 h-3.5" />
                    Chat
                  </Button>
                )}

                {['ACCEPTED', 'IN_PROGRESS'].includes(b.status) && (
                  <Button size="sm" onClick={() => setTrackTarget(b)}>
                    <Navigation className="w-3.5 h-3.5" />
                    Track Live
                  </Button>
                )}

                {['REQUESTED', 'ACCEPTED'].includes(b.status) && (
                  <Button
                    variant="dangerOutline"
                    size="sm"
                    disabled={cancelMutation.isPending}
                    onClick={() => cancelMutation.mutate(b.id)}
                  >
                    Cancel Booking
                  </Button>
                )}

                {b.status === 'COMPLETED' && !b.review && (
                  <Button
                    size="sm"
                    onClick={() => {
                      reviewForm.reset({ rating: 5, comment: '' });
                      setReviewTarget(b);
                    }}
                  >
                    <Star className="w-3.5 h-3.5" />
                    Leave Review
                  </Button>
                )}

                {b.review && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#D1FAE5] dark:bg-[#064E3B] text-[#065F46] dark:text-[#6EE7B7] text-xs font-semibold">
                    <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B] dark:fill-[#FBBF24] dark:text-[#FBBF24]" />
                    Rated {b.review.rating}/5
                  </span>
                )}

                <Button
                  variant="ghost"
                  size="sm"
                  className="ml-auto"
                  onClick={() => {
                    complaintForm.reset({ subject: '', description: '' });
                    setComplaintTarget(b);
                  }}
                >
                  <MessageSquareWarning className="w-3.5 h-3.5" />
                  Report Issue
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={Boolean(timelineBookingId)} onOpenChange={(o) => !o && setTimelineBookingId(null)}>
        <SheetContent
          side="right"
          title="Booking Status Timeline"
          description="Click any step to inspect audit details"
        >
          {timelineLoading ? (
            <BookingCardSkeleton />
          ) : (
            <BookingTimeline history={timelineBooking?.statusHistory || []} />
          )}
        </SheetContent>
      </Dialog>

      <Dialog open={Boolean(reviewTarget)} onOpenChange={(o) => !o && setReviewTarget(null)}>
        <DialogContent
          size="sm"
          title={`Review ${reviewTarget?.provider?.user?.name || ''}`}
          description="Share your experience for this completed service"
        >
          <form onSubmit={reviewForm.handleSubmit(submitReview)} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-[#292524] dark:text-[#FAFAF9] mb-1">
                Rating
              </label>
              <select
                {...reviewForm.register('rating')}
                className="w-full px-3 py-2 rounded-lg border border-[#E7E5E4] dark:border-[#44403C] text-sm bg-white dark:bg-[#1C1917] text-[#292524] dark:text-[#FAFAF9]"
              >
                {[5, 4, 3, 2, 1].map((r) => (
                  <option key={r} value={r}>
                    {r} Star{r > 1 ? 's' : ''}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#292524] dark:text-[#FAFAF9] mb-1">
                Comment
              </label>
              <textarea
                rows={3}
                {...reviewForm.register('comment')}
                placeholder="Share how the service went..."
                className="w-full px-3 py-2 rounded-lg border border-[#E7E5E4] dark:border-[#44403C] text-sm bg-white dark:bg-[#1C1917] text-[#292524] dark:text-[#FAFAF9]"
              />
              {reviewForm.formState.errors.comment && (
                <p className="text-xs text-[#991B1B] dark:text-[#FCA5A5] mt-1">
                  {reviewForm.formState.errors.comment.message}
                </p>
              )}
            </div>
            <Button type="submit" loading={reviewForm.formState.isSubmitting} className="w-full">
              Submit Review
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(complaintTarget)} onOpenChange={(o) => !o && setComplaintTarget(null)}>
        <DialogContent
          size="md"
          title="File a Complaint"
          description="An admin will review your report and notify you with a resolution"
        >
          <form onSubmit={complaintForm.handleSubmit(submitComplaint)} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-[#292524] dark:text-[#FAFAF9] mb-1">
                Subject
              </label>
              <input
                type="text"
                {...complaintForm.register('subject')}
                placeholder="Brief summary of the issue"
                className="w-full px-3 py-2 rounded-lg border border-[#E7E5E4] dark:border-[#44403C] text-sm bg-white dark:bg-[#1C1917] text-[#292524] dark:text-[#FAFAF9]"
              />
              {complaintForm.formState.errors.subject && (
                <p className="text-xs text-[#991B1B] dark:text-[#FCA5A5] mt-1">
                  {complaintForm.formState.errors.subject.message}
                </p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-[#292524] dark:text-[#FAFAF9] mb-1">
                Description
              </label>
              <textarea
                rows={4}
                {...complaintForm.register('description')}
                placeholder="Describe what happened..."
                className="w-full px-3 py-2 rounded-lg border border-[#E7E5E4] dark:border-[#44403C] text-sm bg-white dark:bg-[#1C1917] text-[#292524] dark:text-[#FAFAF9]"
              />
              {complaintForm.formState.errors.description && (
                <p className="text-xs text-[#991B1B] dark:text-[#FCA5A5] mt-1">
                  {complaintForm.formState.errors.description.message}
                </p>
              )}
            </div>
            <Button
              type="submit"
              variant="danger"
              loading={complaintForm.formState.isSubmitting}
              className="w-full"
            >
              Submit Complaint
            </Button>
          </form>
        </DialogContent>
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
        mode="customer"
      />
    </TransitionWrapper>
  );
}
