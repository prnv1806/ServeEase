import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Star } from 'lucide-react';
import axiosClient, { getApiErrorMessage } from '../../api/axiosClient.js';
import TransitionWrapper from '../../components/TransitionWrapper.jsx';
import Avatar from '../../components/ui/Avatar.jsx';
import { PageSkeleton } from '../../components/ui/Skeletons.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import ErrorBanner from '../../components/ErrorBanner.jsx';

export default function ProviderReviewsPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['provider-reviews'],
    queryFn: async () => (await axiosClient.get('/provider/reviews')).data.data,
  });

  if (isLoading) return <PageSkeleton />;

  const reviews = data?.reviews || [];

  return (
    <TransitionWrapper className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#292524] dark:text-[#FAFAF9]">Customer Reviews</h1>
        <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1">
          Verified feedback submitted after completed bookings.
        </p>
      </div>

      {error && <ErrorBanner message={getApiErrorMessage(error, 'Failed to load reviews.')} />}

      <div className="glass-card rounded-2xl p-6 flex flex-wrap items-center gap-6">
        <div className="text-center pr-6 border-r border-[#E7E5E4] dark:border-[#44403C]">
          <p className="text-4xl font-bold text-[#292524] dark:text-[#FAFAF9]">
            {Number(data?.averageRating || 0).toFixed(1)}
          </p>
          <div className="flex items-center justify-center gap-1 mt-1 text-[#F59E0B] dark:text-[#FBBF24]">
            {[1, 2, 3, 4, 5].map((s) => (
              <Star
                key={s}
                className={`w-4 h-4 ${
                  s <= Math.round(data?.averageRating || 0)
                    ? 'fill-[#F59E0B] text-[#F59E0B] dark:fill-[#FBBF24] dark:text-[#FBBF24]'
                    : 'text-[#E7E5E4] dark:text-[#44403C]'
                }`}
              />
            ))}
          </div>
          <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-1">{data?.totalReviews || 0} total reviews</p>
        </div>

        <div className="flex-1 min-w-[200px] space-y-1.5">
          {[5, 4, 3, 2, 1].map((star) => {
            const count = reviews.filter((r) => r.rating === star).length;
            const pct = reviews.length ? Math.round((count / reviews.length) * 100) : 0;
            return (
              <div key={star} className="flex items-center gap-2 text-xs">
                <span className="w-6 font-semibold">{star}★</span>
                <div className="flex-1 h-2 rounded-full bg-[#FEF3C7] dark:bg-[#3F3A36] overflow-hidden">
                  <div className="h-full bg-[#F59E0B] dark:bg-[#FBBF24] rounded-full" style={{ width: `${pct}%` }} />
                </div>
                <span className="w-8 text-right text-[#57534E] dark:text-[#A8A29E]">{count}</span>
              </div>
            );
          })}
        </div>
      </div>

      {reviews.length === 0 ? (
        <EmptyState
          icon={Star}
          title="No reviews received yet"
          description="Customers can leave a 1–5 star review once their booking reaches Completed status."
        />
      ) : (
        <div className="space-y-3">
          {reviews.map((rev) => (
            <div key={rev.id} className="glass-card rounded-xl p-5 flex gap-4">
              <Avatar name={rev.customer?.name} size="md" />
              <div className="flex-1 space-y-1">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-sm text-[#292524] dark:text-[#FAFAF9]">
                      {rev.customer?.name}
                    </p>
                    <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">{rev.booking?.service?.title}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FEF3C7] dark:bg-[#451A03] text-[#92400E] dark:text-[#FCD34D] text-xs font-semibold">
                    <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B] dark:fill-[#FBBF24] dark:text-[#FBBF24]" />
                    {rev.rating}/5
                  </span>
                </div>
                <p className="text-sm text-[#292524] dark:text-[#FAFAF9] pt-1">{rev.comment}</p>
                <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">{new Date(rev.createdAt).toLocaleDateString()}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </TransitionWrapper>
  );
}
