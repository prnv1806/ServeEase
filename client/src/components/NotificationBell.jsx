import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import * as Popover from '@radix-ui/react-popover';
import { formatDistanceToNow } from 'date-fns';
import { Bell, CheckCheck } from 'lucide-react';
import axiosClient from '../api/axiosClient.js';

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await axiosClient.get('/notifications');
      setNotifications(res.data.data.notifications || []);
      setUnreadCount(res.data.data.unreadCount || 0);
    } catch {
      // ignore transient errors in background polling
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
    const timer = setInterval(fetchNotifications, 30000);
    const onRefreshEvent = () => fetchNotifications();
    const onFocus = () => fetchNotifications();
    const onVisibility = () => {
      if (document.visibilityState === 'visible') fetchNotifications();
    };

    window.addEventListener('serveease:notifications-refresh', onRefreshEvent);
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      clearInterval(timer);
      window.removeEventListener('serveease:notifications-refresh', onRefreshEvent);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [fetchNotifications]);

  const markRead = async (id) => {
    try {
      await axiosClient.patch(`/notifications/${id}/read`);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch {
      // ignore
    }
  };

  const markAllRead = async () => {
    try {
      await axiosClient.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  return (
    <Popover.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) fetchNotifications();
      }}
    >
      <Popover.Trigger asChild>
        <button
          type="button"
          className="relative p-2 rounded-lg text-[#57534E] dark:text-[#A8A29E] hover:bg-[#FEF3C7] dark:hover:bg-[#3F3A36] hover:text-[#292524] dark:hover:text-[#FAFAF9] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2410C]"
          aria-label={`Notifications (${unreadCount} unread)`}
        >
          <Bell className="w-5 h-5" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#C2410C] text-white text-[11px] font-bold flex items-center justify-center">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={8}
          className="z-50 w-80 sm:w-96 bg-white dark:bg-[#292524] rounded-xl border border-[#E7E5E4] dark:border-[#44403C] shadow-xl overflow-hidden focus:outline-none"
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-[#E7E5E4] dark:border-[#44403C]">
            <span className="text-sm font-semibold text-[#292524] dark:text-[#FAFAF9]">
              Notifications
            </span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#C2410C] dark:text-[#FB923C] hover:underline"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-[#E7E5E4] dark:divide-[#44403C]">
            {notifications.length === 0 ? (
              <p className="p-6 text-center text-sm text-[#57534E] dark:text-[#A8A29E]">
                No notifications yet.
              </p>
            ) : (
              notifications.slice(0, 8).map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => !n.isRead && markRead(n.id)}
                  className={`w-full text-left px-4 py-3 transition hover:bg-[#FEF3C7]/60 dark:hover:bg-[#3F3A36] ${
                    !n.isRead ? 'bg-[#FEF3C7]/70 dark:bg-[#3F3A36]/70' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-medium text-[#292524] dark:text-[#FAFAF9]">{n.title}</p>
                    {!n.isRead && (
                      <span className="w-2 h-2 rounded-full bg-[#C2410C] dark:bg-[#FB923C] mt-1.5 shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-0.5 leading-relaxed">
                    {n.message}
                  </p>
                  <p className="text-[11px] text-[#57534E]/80 dark:text-[#A8A29E]/80 mt-1">
                    {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                  </p>
                </button>
              ))
            )}
          </div>

          <div className="border-t border-[#E7E5E4] dark:border-[#44403C] px-4 py-2.5 bg-[#FEF3C7]/40 dark:bg-[#3F3A36]/50 text-center">
            <Link
              to="/notifications"
              onClick={() => setOpen(false)}
              className="text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] hover:underline"
            >
              View all notifications
            </Link>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
