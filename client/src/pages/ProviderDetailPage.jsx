import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { ArrowLeft, Calendar, Clock, MapPin, ShieldCheck, Star } from 'lucide-react';
import axiosClient, { getApiErrorCode, getApiErrorMessage } from '../api/axiosClient.js';
import { useAuth } from '../context/AuthContext.jsx';
import TransitionWrapper from '../components/TransitionWrapper.jsx';
import Avatar from '../components/ui/Avatar.jsx';
import Button from '../components/ui/Button.jsx';
import SlotPicker from '../components/ui/SlotPicker.jsx';
import { PageSkeleton } from '../components/ui/Skeletons.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorBanner from '../components/ErrorBanner.jsx';

const bookingSchema = z.object({
  serviceId: z.string().min(1, 'Please select a service.'),
  slotId: z.string().min(1, 'Please select an available time slot.'),
  serviceAddress: z.string().trim().min(5, 'Service address must be at least 5 characters.').max(500),
  notes: z.string().trim().max(1000).optional(),
});

export default function ProviderDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [conflictBanner, setConflictBanner] = useState('');

  const { data: provider, isLoading, error } = useQuery({
    queryKey: ['provider', id],
    queryFn: async () => {
      const res = await axiosClient.get(`/providers/${id}`);
      return res.data.data;
    },
  });

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      serviceId: '',
      slotId: '',
      serviceAddress: '',
      notes: '',
    },
  });

  const selectedServiceId = watch('serviceId');
  const selectedSlotId = watch('slotId');

  useEffect(() => {
    if (provider?.services?.length && !selectedServiceId) {
      setValue('serviceId', provider.services[0].id);
    }
  }, [provider, selectedServiceId, setValue]);

  const onSubmit = async (values) => {
    setConflictBanner('');
    if (!user) {
      navigate(`/login?redirectTo=${encodeURIComponent(`/providers/${id}`)}`);
      return;
    }
    if (user.role !== 'CUSTOMER') {
      toast.error('Only Customer accounts can submit booking requests.');
      return;
    }

    try {
      await axiosClient.post('/bookings', {
        providerId: provider.id,
        serviceId: values.serviceId,
        slotId: values.slotId,
        serviceAddress: values.serviceAddress,
        notes: values.notes || undefined,
      });
      toast.success('Booking request submitted!');
      window.dispatchEvent(new Event('serveease:notifications-refresh'));
      queryClient.invalidateQueries({ queryKey: ['provider', id] });
      queryClient.invalidateQueries({ queryKey: ['customer-bookings'] });
      navigate('/customer/bookings');
    } catch (err) {
      const code = getApiErrorCode(err);
      const msg = getApiErrorMessage(err, 'Could not place booking.');
      if (code === 'SLOT_CONFLICT') {
        setConflictBanner(msg);
        setValue('slotId', '');
        queryClient.invalidateQueries({ queryKey: ['provider', id] });
      }
      toast.error(msg);
    }
  };

  if (isLoading) return <PageSkeleton />;
  if (error || !provider) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 space-y-4">
        <ErrorBanner message={getApiErrorMessage(error, 'Provider not found.')} />
        <Link to="/providers" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#C2410C] dark:text-[#FB923C]">
          <ArrowLeft className="w-4 h-4" /> Back to Providers
        </Link>
      </div>
    );
  }

  return (
    <TransitionWrapper className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <Link
        to="/providers"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#C2410C] dark:text-[#FB923C] hover:underline"
      >
        <ArrowLeft className="w-4 h-4" /> Back to all providers
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-card rounded-2xl p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <Avatar name={provider.user.name} size="xl" status="online" />
                <div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#065F46] dark:text-[#6EE7B7] bg-[#D1FAE5] dark:bg-[#064E3B] px-2.5 py-0.5 rounded-full border border-[#A7F3D0] dark:border-[#065F46] mb-1.5">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Admin Verified Provider
                  </span>
                  <h1 className="text-2xl sm:text-3xl font-bold text-[#292524] dark:text-[#FAFAF9]">
                    {provider.user.name}
                  </h1>
                  <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-0.5">
                    {provider.experienceYears} years of experience
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FEF3C7] dark:bg-[#451A03] border border-[#FDE68A] dark:border-[#78350F] text-[#92400E] dark:text-[#FCD34D] font-semibold text-sm">
                <Star className="w-4 h-4 fill-[#F59E0B] text-[#F59E0B] dark:fill-[#FBBF24] dark:text-[#FBBF24]" />
                {Number(provider.averageRating || 0).toFixed(1)}
                <span className="text-xs font-normal">({provider.totalReviews} reviews)</span>
              </div>
            </div>

            <p className="mt-4 text-sm text-[#292524] dark:text-[#FAFAF9] leading-relaxed">{provider.bio}</p>

            <div className="mt-4 flex flex-wrap gap-2">
              {(provider.serviceAreas || []).map((a) => (
                <span
                  key={a}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FEF3C7]/70 dark:bg-[#3F3A36] text-[#292524] dark:text-[#FAFAF9] text-xs font-medium"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#57534E] dark:text-[#A8A29E]" />
                  {a}
                </span>
              ))}
            </div>
          </div>

          <div className="glass-card rounded-2xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#292524] dark:text-[#FAFAF9]">Offered Services</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(provider.services || []).map((service) => {
                const selected = selectedServiceId === service.id;
                return (
                  <button
                    key={service.id}
                    type="button"
                    onClick={() => setValue('serviceId', service.id, { shouldValidate: true })}
                    className={`text-left p-4 rounded-xl border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2410C] ${
                      selected
                        ? 'border-[#C2410C] bg-[#FEF3C7]/60 dark:bg-[#3F3A36] ring-2 ring-[#C2410C]/20'
                        : 'border-[#E7E5E4] dark:border-[#44403C] hover:bg-[#FEF3C7]/30 dark:hover:bg-[#3F3A36]/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-semibold uppercase text-[#C2410C] dark:text-[#FB923C]">
                        {service.category?.name}
                      </span>
                      <span className="text-base font-bold text-[#292524] dark:text-[#FAFAF9]">
                        ₹{Number(service.price)}
                      </span>
                    </div>
                    <h3 className="font-semibold text-[#292524] dark:text-[#FAFAF9] mt-1">{service.title}</h3>
                    <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-1">{service.description}</p>
                    <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-2 inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> {service.durationMinutes} mins
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="glass-card rounded-2xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#292524] dark:text-[#FAFAF9]">
              Customer Reviews ({provider.reviews?.meta?.total || 0})
            </h2>
            {!provider.reviews?.items?.length ? (
              <p className="text-sm text-[#57534E] dark:text-[#A8A29E]">
                No reviews yet. Be the first to review after a completed booking.
              </p>
            ) : (
              <div className="divide-y divide-[#E7E5E4] dark:divide-[#44403C]">
                {provider.reviews.items.map((rev) => (
                  <div key={rev.id} className="py-3.5 first:pt-0 last:pb-0 flex gap-3">
                    <Avatar name={rev.customer?.name} size="sm" />
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-sm text-[#292524] dark:text-[#FAFAF9]">
                          {rev.customer?.name}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#92400E] dark:text-[#FBBF24]">
                          <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B] dark:fill-[#FBBF24] dark:text-[#FBBF24]" />
                          {rev.rating}/5
                        </span>
                      </div>
                      <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1">{rev.comment}</p>
                      <p className="text-xs text-[#57534E]/80 dark:text-[#A8A29E]/80 mt-1">
                        {new Date(rev.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-1">
          <div className="glass-card rounded-2xl p-6 sticky top-24 space-y-5">
            <div>
              <h2 className="text-lg font-bold text-[#292524] dark:text-[#FAFAF9]">Book an Appointment</h2>
              <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-0.5">
                Pay after service • Fixed time slot
              </p>
            </div>

            <ErrorBanner message={conflictBanner} onDismiss={() => setConflictBanner('')} />

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#292524] dark:text-[#FAFAF9] mb-1.5">
                  Selected Service
                </label>
                <select
                  {...register('serviceId')}
                  className="w-full px-3 py-2 rounded-lg border border-[#E7E5E4] dark:border-[#44403C] text-sm bg-white dark:bg-[#1C1917] text-[#292524] dark:text-[#FAFAF9] focus:outline-none focus:ring-2 focus:ring-[#C2410C]"
                >
                  {(provider.services || []).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title} — ₹{Number(s.price)}
                    </option>
                  ))}
                </select>
                {errors.serviceId && (
                  <p className="text-xs text-[#991B1B] dark:text-[#FCA5A5] mt-1">{errors.serviceId.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-[#292524] dark:text-[#FAFAF9] mb-1.5">
                  Select Date &amp; Time Slot
                </label>
                {!provider.availabilitySlots?.length ? (
                  <EmptyState
                    icon={Calendar}
                    title="No upcoming availability"
                    description="This provider has no upcoming open slots. Check back later."
                  />
                ) : (
                  <SlotPicker
                    slots={provider.availabilitySlots}
                    selectedSlotId={selectedSlotId}
                    onSelectSlot={(slotId) => setValue('slotId', slotId, { shouldValidate: true })}
                  />
                )}
                {errors.slotId && (
                  <p className="text-xs text-[#991B1B] dark:text-[#FCA5A5] mt-1.5">{errors.slotId.message}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="booking-address"
                  className="block text-sm font-medium text-[#292524] dark:text-[#FAFAF9] mb-1"
                >
                  Service Address
                </label>
                <textarea
                  id="booking-address"
                  rows={2}
                  {...register('serviceAddress')}
                  placeholder="House/Flat no., street, landmark..."
                  className="w-full px-3 py-2 rounded-lg border border-[#E7E5E4] dark:border-[#44403C] text-sm bg-white dark:bg-[#1C1917] text-[#292524] dark:text-[#FAFAF9] focus:outline-none focus:ring-2 focus:ring-[#C2410C]"
                />
                {errors.serviceAddress && (
                  <p className="text-xs text-[#991B1B] dark:text-[#FCA5A5] mt-1">{errors.serviceAddress.message}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="booking-notes"
                  className="block text-sm font-medium text-[#292524] dark:text-[#FAFAF9] mb-1"
                >
                  Notes (Optional)
                </label>
                <input
                  id="booking-notes"
                  type="text"
                  {...register('notes')}
                  placeholder="Describe the issue briefly..."
                  className="w-full px-3 py-2 rounded-lg border border-[#E7E5E4] dark:border-[#44403C] text-sm bg-white dark:bg-[#1C1917] text-[#292524] dark:text-[#FAFAF9] focus:outline-none focus:ring-2 focus:ring-[#C2410C]"
                />
              </div>

              <Button
                type="submit"
                loading={isSubmitting}
                disabled={!provider.availabilitySlots?.length}
                className="w-full"
              >
                {isSubmitting
                  ? 'Submitting Request...'
                  : user
                    ? 'Request Booking (Pay After Service)'
                    : 'Log in to Request Booking'}
              </Button>
            </form>
          </div>
        </div>
      </div>
    </TransitionWrapper>
  );
}
