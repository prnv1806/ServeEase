import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { formatDistanceToNow } from 'date-fns';
import { toast } from 'sonner';
import { Bell, CheckCheck } from 'lucide-react';
import axiosClient, { getApiErrorMessage } from '../api/axiosClient.js';
import TransitionWrapper from '../components/TransitionWrapper.jsx';
import Button from '../components/ui/Button.jsx';
import { BookingCardSkeleton } from '../components/ui/Skeletons.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorBanner from '../components/ErrorBanner.jsx';

export default function NotificationsPage() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState('ALL');

  const { data, isLoading, error } = useQuery({
    queryKey: ['notifications-list'],
    queryFn: async () => (await axiosClient.get('/notifications')).data.data,
  });

  const markOneMutation = useMutation({
    mutationFn: (id) => axiosClient.patch(`/notifications/${id}/read`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications-list'] });
      window.dispatchEvent(new Event('serveease:notifications-refresh'));
    },
  });

  const markAllMutation = useMutation({
    mutationFn: () => axiosClient.patch('/notifications/read-all'),
    onSuccess: () => {
      toast.success('All notifications marked as read.');
      queryClient.invalidateQueries({ queryKey: ['notifications-list'] });
      window.dispatchEvent(new Event('serveease:notifications-refresh'));
    },
  });

  const notifications = data?.notifications || [];
  const unreadCount = data?.unreadCount || 0;
  const visible = filter === 'UNREAD' ? notifications.filter((n) => !n.isRead) : notifications;

  return (
    <TransitionWrapper className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#292524] dark:text-[#FAFAF9]">Notifications</h1>
          <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1">
            {unreadCount} unread update{unreadCount === 1 ? '' : 's'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {['ALL', 'UNREAD'].map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                filter === f
                  ? 'bg-[#C2410C] text-white border-[#C2410C]'
                  : 'bg-white dark:bg-[#292524] text-[#57534E] dark:text-[#A8A29E] border-[#E7E5E4] dark:border-[#44403C]'
              }`}
            >
              {f}
            </button>
          ))}
          {unreadCount > 0 && (
            <Button size="sm" variant="outline" loading={markAllMutation.isPending} onClick={() => markAllMutation.mutate()}>
              <CheckCheck className="w-4 h-4" />
              Mark all read
            </Button>
          )}
        </div>
      </div>

      {error && <ErrorBanner message={getApiErrorMessage(error, 'Failed to load notifications.')} />}

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <BookingCardSkeleton key={i} />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={Bell}
          title={filter === 'UNREAD' ? 'All caught up!' : 'No notifications yet'}
          description="You'll receive real-time updates here whenever bookings or approvals change."
        />
      ) : (
        <div className="glass-card rounded-2xl divide-y divide-[#E7E5E4] dark:divide-[#44403C] overflow-hidden">
          {visible.map((n) => (
            <div
              key={n.id}
              className={`p-4 flex items-start justify-between gap-4 ${
                !n.isRead ? 'bg-[#FEF3C7]/60 dark:bg-[#3F3A36]/70' : ''
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  {!n.isRead && <span className="w-2 h-2 rounded-full bg-[#C2410C] dark:bg-[#FB923C] shrink-0" />}
                  <h2 className="text-sm font-semibold text-[#292524] dark:text-[#FAFAF9]">{n.title}</h2>
                </div>
                <p className="text-sm text-[#57534E] dark:text-[#A8A29E]">{n.message}</p>
                <p className="text-xs text-[#57534E]/80 dark:text-[#A8A29E]/80">
                  {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                </p>
              </div>
              {!n.isRead && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => markOneMutation.mutate(n.id)}
                >
                  Mark read
                </Button>
              )}
            </div>
          ))}
        </div>
      )}
    </TransitionWrapper>
  );
}
