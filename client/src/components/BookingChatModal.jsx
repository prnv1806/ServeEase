import React, { useEffect, useRef, useState } from 'react';
import { Loader2, MessageCircle, Send } from 'lucide-react';
import { toast } from 'sonner';
import axiosClient, { getApiErrorMessage } from '../api/axiosClient.js';
import { useAuth } from '../context/AuthContext.jsx';
import { getSocket } from '../lib/socket.js';
import { Dialog, DialogContent } from './ui/Dialog.jsx';
import Button from './ui/Button.jsx';
import Avatar from './ui/Avatar.jsx';

export default function BookingChatModal({ open, onOpenChange, booking }) {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [draft, setDraft] = useState('');
  const [socketConnected, setSocketConnected] = useState(false);
  const bottomRef = useRef(null);

  const counterpartName =
    user?.role === 'CUSTOMER'
      ? booking?.provider?.user?.name || 'Service Provider'
      : booking?.customer?.name || 'Customer';

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  useEffect(() => {
    if (!open || !booking?.id) return undefined;

    let active = true;
    const socket = getSocket();

    const loadHistory = async () => {
      setLoading(true);
      try {
        const res = await axiosClient.get(`/bookings/${booking.id}/messages`);
        if (active) {
          setMessages(res.data?.data || []);
        }
      } catch (err) {
        if (active) {
          toast.error(getApiErrorMessage(err, 'Failed to load chat history.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    const joinRoom = () => {
      socket.emit('join_booking_room', { bookingId: booking.id }, (ack) => {
        if (active && ack?.ok) {
          setSocketConnected(true);
        }
      });
    };

    const handleConnect = () => {
      if (active) setSocketConnected(true);
      joinRoom();
    };

    const handleDisconnect = () => {
      if (active) setSocketConnected(false);
    };

    const handleReceiveMessage = (incoming) => {
      if (!active || !incoming || incoming.bookingId !== booking.id) return;
      setMessages((prev) => {
        if (prev.some((m) => m.id === incoming.id)) return prev;
        return [...prev, incoming];
      });
    };

    loadHistory();

    setSocketConnected(Boolean(socket.connected));
    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('receive_message', handleReceiveMessage);

    if (socket.connected) {
      joinRoom();
    } else {
      socket.connect();
    }

    return () => {
      active = false;
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('receive_message', handleReceiveMessage);
    };
  }, [open, booking?.id]);

  const appendUniqueMessage = (msg) => {
    if (!msg) return;
    setMessages((prev) => {
      if (prev.some((m) => m.id === msg.id)) return prev;
      return [...prev, msg];
    });
  };

  const handleSend = async (e) => {
    e.preventDefault();
    const content = draft.trim();
    if (!content || !booking?.id || sending) return;

    setSending(true);
    const socket = getSocket();

    if (socket.connected) {
      socket.emit('send_message', { bookingId: booking.id, content }, async (ack) => {
        if (ack?.ok) {
          appendUniqueMessage(ack.message);
          setDraft('');
          setSending(false);
          return;
        }
        // Fallback to REST if socket ack reports an error
        try {
          const res = await axiosClient.post(`/bookings/${booking.id}/messages`, { content });
          appendUniqueMessage(res.data?.data);
          setDraft('');
        } catch (err) {
          toast.error(getApiErrorMessage(err, ack?.error || 'Could not send message.'));
        } finally {
          setSending(false);
        }
      });
      return;
    }

    try {
      const res = await axiosClient.post(`/bookings/${booking.id}/messages`, { content });
      appendUniqueMessage(res.data?.data);
      setDraft('');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not send message.'));
    } finally {
      setSending(false);
    }
  };

  const formatTime = (iso) => {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        size="md"
        title={booking?.service?.title ? `Chat • ${booking.service.title}` : 'Booking Chat'}
        description={`Conversation with ${counterpartName}`}
        className="p-0 overflow-hidden"
      >
        <div className="px-6 py-3 bg-[#FEF3C7]/60 dark:bg-[#3F3A36]/70 border-y border-[#E7E5E4] dark:border-[#44403C] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Avatar name={counterpartName} size="sm" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#292524] dark:text-[#FAFAF9] truncate">
                {counterpartName}
              </p>
              <p className="text-[11px] text-[#57534E] dark:text-[#A8A29E] truncate">
                {booking?.slot?.slotDate} • {booking?.slot?.startTime} – {booking?.slot?.endTime}
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white dark:bg-[#292524] border border-[#E7E5E4] dark:border-[#44403C] text-[#292524] dark:text-[#FAFAF9]">
            <span
              className={`w-2 h-2 rounded-full ${
                socketConnected ? 'bg-[#065F46] dark:bg-[#6EE7B7]' : 'bg-[#F59E0B] animate-pulse'
              }`}
            />
            {socketConnected ? 'Live' : 'Connecting'}
          </span>
        </div>

        <div className="h-80 overflow-y-auto px-5 py-4 space-y-3 bg-[#FFFBEB] dark:bg-[#1C1917]">
          {loading ? (
            <div className="h-full flex flex-col items-center justify-center gap-2 text-sm text-[#57534E] dark:text-[#A8A29E]">
              <Loader2 className="w-5 h-5 animate-spin text-[#C2410C] dark:text-[#FB923C]" />
              <span>Loading messages...</span>
            </div>
          ) : messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-4">
              <div className="w-11 h-11 rounded-full bg-[#FEF3C7] dark:bg-[#3F3A36] flex items-center justify-center mb-2">
                <MessageCircle className="w-5 h-5 text-[#C2410C] dark:text-[#FB923C]" />
              </div>
              <p className="text-sm font-semibold text-[#292524] dark:text-[#FAFAF9]">
                No messages yet
              </p>
              <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-1">
                Coordinate arrival time, entry instructions, or job details in real time.
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const isMine = msg.senderId === user?.id || msg.sender?.id === user?.id;
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                >
                  <span className="text-[10px] font-medium text-[#57534E] dark:text-[#A8A29E] mb-1 px-1">
                    {isMine ? 'You' : msg.sender?.name || counterpartName} •{' '}
                    {formatTime(msg.createdAt)}
                  </span>
                  <div
                    className={`max-w-[80%] px-3.5 py-2.5 text-sm leading-relaxed break-words shadow-sm ${
                      isMine
                        ? 'bg-[#C2410C] text-white rounded-2xl rounded-br-sm'
                        : 'bg-white dark:bg-[#292524] text-[#292524] dark:text-[#FAFAF9] border border-[#E7E5E4] dark:border-[#44403C] rounded-2xl rounded-bl-sm'
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        <form
          onSubmit={handleSend}
          className="p-4 bg-white dark:bg-[#292524] border-t border-[#E7E5E4] dark:border-[#44403C] flex items-center gap-2"
        >
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={2000}
            placeholder={`Message ${counterpartName}...`}
            className="flex-1 rounded-xl border border-[#E7E5E4] dark:border-[#44403C] bg-[#FFFBEB] dark:bg-[#1C1917] px-3.5 py-2.5 text-sm text-[#292524] dark:text-[#FAFAF9] placeholder:text-[#57534E]/70 dark:placeholder:text-[#A8A29E]/70 focus:outline-none focus:ring-2 focus:ring-[#C2410C]"
          />
          <Button
            type="submit"
            size="md"
            disabled={!draft.trim() || sending}
            loading={sending}
            className="shrink-0"
          >
            <Send className="w-4 h-4" />
            Send
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
