import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { addDays, format } from 'date-fns';
import { toast } from 'sonner';
import { Calendar, CalendarPlus, Clock, MessageCircle, Plus, Trash2 } from 'lucide-react';
import axiosClient, { getApiErrorMessage } from '../../api/axiosClient.js';
import TransitionWrapper from '../../components/TransitionWrapper.jsx';
import BookingChatModal from '../../components/BookingChatModal.jsx';
import Button from '../../components/ui/Button.jsx';
import SlotPicker from '../../components/ui/SlotPicker.jsx';
import { Dialog, DialogContent } from '../../components/ui/Dialog.jsx';
import { BookingCardSkeleton } from '../../components/ui/Skeletons.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import ErrorBanner from '../../components/ErrorBanner.jsx';

const PRESET_WINDOWS = [
  { label: '09:00 – 10:00', startTime: '09:00', endTime: '10:00' },
  { label: '11:00 – 12:00', startTime: '11:00', endTime: '12:00' },
  { label: '14:00 – 15:00', startTime: '14:00', endTime: '15:00' },
  { label: '16:00 – 17:00', startTime: '16:00', endTime: '17:00' },
];

export default function ProviderAvailabilityPage() {
  const queryClient = useQueryClient();
  const tomorrow = format(addDays(new Date(), 1), 'yyyy-MM-dd');

  const [slotDate, setSlotDate] = useState(tomorrow);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');

  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkStartDate, setBulkStartDate] = useState(tomorrow);
  const [bulkDays, setBulkDays] = useState(3);
  const [selectedWindows, setSelectedWindows] = useState(['09:00', '11:00', '16:00']);
  const [chatTarget, setChatTarget] = useState(null);

  const { data: slots = [], isLoading, error } = useQuery({
    queryKey: ['provider-slots'],
    queryFn: async () => (await axiosClient.get('/provider/slots')).data.data || [],
  });

  const { data: bookings = [] } = useQuery({
    queryKey: ['provider-bookings'],
    queryFn: async () => (await axiosClient.get('/bookings', { params: { limit: 50 } })).data.data || [],
  });

  const activeBookingBySlotId = useMemo(() => {
    const map = {};
    for (const b of bookings) {
      if (b.slotId && ['REQUESTED', 'ACCEPTED', 'IN_PROGRESS'].includes(b.status)) {
        map[b.slotId] = b;
      }
    }
    return map;
  }, [bookings]);

  const createMutation = useMutation({
    mutationFn: (payload) => axiosClient.post('/provider/slots', payload),
    onSuccess: () => {
      toast.success('Availability slot created.');
      queryClient.invalidateQueries({ queryKey: ['provider-slots'] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Could not create slot.')),
  });

  const bulkMutation = useMutation({
    mutationFn: (payload) => axiosClient.post('/provider/slots/bulk', payload),
    onSuccess: (res) => {
      const { created, skipped } = res.data.data;
      toast.success(`Created ${created.length} slots${skipped.length ? ` (${skipped.length} skipped)` : ''}.`);
      setBulkOpen(false);
      queryClient.invalidateQueries({ queryKey: ['provider-slots'] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Bulk creation failed.')),
  });

  const deleteMutation = useMutation({
    mutationFn: (slotId) => axiosClient.delete(`/provider/slots/${slotId}`),
    onSuccess: () => {
      toast.success('Slot deleted.');
      queryClient.invalidateQueries({ queryKey: ['provider-slots'] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Could not delete slot.')),
  });

  const handleCreate = (e) => {
    e.preventDefault();
    if (!slotDate || !startTime || !endTime) {
      toast.error('Date, start time, and end time are required.');
      return;
    }
    if (endTime <= startTime) {
      toast.error('End time must be later than start time.');
      return;
    }
    createMutation.mutate({ slotDate, startTime, endTime });
  };

  const handleBulkSubmit = (e) => {
    e.preventDefault();
    const windows = PRESET_WINDOWS.filter((w) => selectedWindows.includes(w.startTime));
    if (!windows.length) {
      toast.error('Select at least one time window.');
      return;
    }
    const base = new Date(`${bulkStartDate}T00:00:00`);
    const payloadSlots = [];
    for (let i = 0; i < Number(bulkDays); i += 1) {
      const dStr = format(addDays(base, i), 'yyyy-MM-dd');
      for (const w of windows) {
        payloadSlots.push({ slotDate: dStr, startTime: w.startTime, endTime: w.endTime });
      }
    }
    bulkMutation.mutate({ slots: payloadSlots });
  };

  return (
    <TransitionWrapper className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#292524] dark:text-[#FAFAF9]">Availability Schedule</h1>
          <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1">
            Publish fixed appointment windows on your calendar.
          </p>
        </div>
        <Button variant="outline" onClick={() => setBulkOpen(true)}>
          <CalendarPlus className="w-4 h-4" />
          Bulk Create Slots
        </Button>
      </div>

      {error && <ErrorBanner message={getApiErrorMessage(error, 'Failed to load slots.')} />}

      <form
        onSubmit={handleCreate}
        className="glass-card rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-4 gap-4 items-end"
      >
        <div>
          <label className="block text-sm font-medium text-[#292524] dark:text-[#FAFAF9] mb-1">Date</label>
          <input
            type="date"
            value={slotDate}
            onChange={(e) => setSlotDate(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-[#E7E5E4] dark:border-[#44403C] text-sm bg-white dark:bg-[#1C1917] text-[#292524] dark:text-[#FAFAF9]"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-[#292524] dark:text-[#FAFAF9] mb-1">
            Start Time
          </label>
          <input
            type="time"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-[#E7E5E4] dark:border-[#44403C] text-sm bg-white dark:bg-[#1C1917] text-[#292524] dark:text-[#FAFAF9]"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-[#292524] dark:text-[#FAFAF9] mb-1">
            End Time
          </label>
          <input
            type="time"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-[#E7E5E4] dark:border-[#44403C] text-sm bg-white dark:bg-[#1C1917] text-[#292524] dark:text-[#FAFAF9]"
          />
        </div>
        <Button type="submit" loading={createMutation.isPending}>
          <Plus className="w-4 h-4" />
          Add Slot
        </Button>
      </form>

      {isLoading ? (
        <BookingCardSkeleton />
      ) : slots.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No availability slots published"
          description="Add individual slots above or use Bulk Create to open multiple days at once."
          actionLabel="Bulk Create Slots"
          onAction={() => setBulkOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="glass-card rounded-2xl p-5 lg:col-span-1">
            <h2 className="text-base font-bold text-[#292524] dark:text-[#FAFAF9] mb-3">
              Calendar Heatmap
            </h2>
            <SlotPicker slots={slots} showBooked />
          </div>

          <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3 content-start">
            {slots.map((slot) => {
              const activeBooking = activeBookingBySlotId[slot.id];
              return (
                <div
                  key={slot.id}
                  className="glass-card rounded-xl p-4 flex items-center justify-between gap-2"
                >
                  <div>
                    <p className="font-semibold text-sm text-[#292524] dark:text-[#FAFAF9] flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-[#C2410C] dark:text-[#FB923C]" />
                      {slot.slotDate}
                    </p>
                    <p className="text-xs text-[#57534E] dark:text-[#A8A29E] flex items-center gap-1.5 mt-1">
                      <Clock className="w-3.5 h-3.5" />
                      {slot.startTime} – {slot.endTime}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        slot.isBooked
                          ? 'bg-[#FEF3C7] dark:bg-[#451A03] text-[#92400E] dark:text-[#FCD34D]'
                          : 'bg-[#D1FAE5] dark:bg-[#064E3B] text-[#065F46] dark:text-[#6EE7B7]'
                      }`}
                    >
                      {slot.isBooked ? 'Booked' : 'Open'}
                    </span>
                    {activeBooking && (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setChatTarget(activeBooking)}
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        Chat
                      </Button>
                    )}
                    {!slot.isBooked && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-[#991B1B] dark:text-[#FCA5A5] hover:bg-[#FEE2E2] dark:hover:bg-[#450A0A]"
                        onClick={() => deleteMutation.mutate(slot.id)}
                        aria-label="Delete slot"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <Dialog open={bulkOpen} onOpenChange={setBulkOpen}>
        <DialogContent
          size="md"
          title="Bulk Create Availability Slots"
          description="Generate slots across consecutive days in one step"
        >
          <form onSubmit={handleBulkSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-[#292524] dark:text-[#FAFAF9] mb-1">
                  Start Date
                </label>
                <input
                  type="date"
                  value={bulkStartDate}
                  onChange={(e) => setBulkStartDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E7E5E4] dark:border-[#44403C] text-sm bg-white dark:bg-[#1C1917] text-[#292524] dark:text-[#FAFAF9]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#292524] dark:text-[#FAFAF9] mb-1">
                  Days Count
                </label>
                <select
                  value={bulkDays}
                  onChange={(e) => setBulkDays(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border border-[#E7E5E4] dark:border-[#44403C] text-sm bg-white dark:bg-[#1C1917] text-[#292524] dark:text-[#FAFAF9]"
                >
                  {[1, 3, 5, 7].map((d) => (
                    <option key={d} value={d}>
                      {d} day{d > 1 ? 's' : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#292524] dark:text-[#FAFAF9] mb-2">
                Time Windows
              </label>
              <div className="grid grid-cols-2 gap-2">
                {PRESET_WINDOWS.map((w) => {
                  const active = selectedWindows.includes(w.startTime);
                  return (
                    <button
                      key={w.startTime}
                      type="button"
                      onClick={() =>
                        setSelectedWindows((prev) =>
                          prev.includes(w.startTime)
                            ? prev.filter((x) => x !== w.startTime)
                            : [...prev, w.startTime]
                        )
                      }
                      className={`px-3 py-2 rounded-lg border text-xs font-semibold transition ${
                        active
                          ? 'bg-[#C2410C] text-white border-[#C2410C]'
                          : 'border-[#E7E5E4] dark:border-[#44403C] text-[#292524] dark:text-[#FAFAF9]'
                      }`}
                    >
                      {w.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <Button type="submit" loading={bulkMutation.isPending} className="w-full">
              Create {Number(bulkDays) * selectedWindows.length} Slots
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <BookingChatModal
        open={Boolean(chatTarget)}
        onOpenChange={(o) => !o && setChatTarget(null)}
        booking={chatTarget}
      />
    </TransitionWrapper>
  );
}
