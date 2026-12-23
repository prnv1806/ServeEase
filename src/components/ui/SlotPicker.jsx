import React, { useMemo, useState } from 'react';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isBefore,
  isSameDay,
  isSameMonth,
  parseISO,
  startOfDay,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns';
import { Calendar, ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import { cn } from '../../lib/utils.js';

export default function SlotPicker({
  slots = [],
  selectedSlotId,
  onSelectSlot,
  showBooked = false,
}) {
  const initialDate = useMemo(() => {
    const firstOpen = slots.find((s) => !s.isBooked);
    return firstOpen ? parseISO(firstOpen.slotDate) : new Date();
  }, [slots]);

  const [currentMonth, setCurrentMonth] = useState(() => startOfMonth(initialDate));
  const [selectedDate, setSelectedDate] = useState(() => initialDate);

  const slotsByDate = useMemo(() => {
    const map = new Map();
    for (const s of slots) {
      if (!map.has(s.slotDate)) map.set(s.slotDate, []);
      map.get(s.slotDate).push(s);
    }
    return map;
  }, [slots]);

  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(currentMonth));
    const end = endOfWeek(endOfMonth(currentMonth));
    return eachDayOfInterval({ start, end });
  }, [currentMonth]);

  const selectedDateKey = format(selectedDate, 'yyyy-MM-dd');
  const daySlots = useMemo(() => {
    const list = slotsByDate.get(selectedDateKey) || [];
    return showBooked ? list : list.filter((s) => !s.isBooked);
  }, [slotsByDate, selectedDateKey, showBooked]);

  const today = startOfDay(new Date());

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#E7E5E4] dark:border-[#44403C] bg-[#FFFBEB] dark:bg-[#1C1917] p-3">
        <div className="flex items-center justify-between mb-3">
          <button
            type="button"
            onClick={() => setCurrentMonth((m) => subMonths(m, 1))}
            className="p-1.5 rounded-lg hover:bg-[#FEF3C7] dark:hover:bg-[#3F3A36] text-[#57534E] dark:text-[#A8A29E]"
            aria-label="Previous month"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-sm font-semibold text-[#292524] dark:text-[#FAFAF9]">
            {format(currentMonth, 'MMMM yyyy')}
          </span>
          <button
            type="button"
            onClick={() => setCurrentMonth((m) => addMonths(m, 1))}
            className="p-1.5 rounded-lg hover:bg-[#FEF3C7] dark:hover:bg-[#3F3A36] text-[#57534E] dark:text-[#A8A29E]"
            aria-label="Next month"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-[#57534E] dark:text-[#A8A29E] mb-1">
          {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
            <div key={d} className="py-1">
              {d}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {days.map((day) => {
            const key = format(day, 'yyyy-MM-dd');
            const dayAll = slotsByDate.get(key) || [];
            const availableCount = dayAll.filter((s) => !s.isBooked).length;
            const hasAny = showBooked ? dayAll.length > 0 : availableCount > 0;
            const isSelected = isSameDay(day, selectedDate);
            const inMonth = isSameMonth(day, currentMonth);
            const isPastDay = isBefore(day, today);

            return (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedDate(day)}
                className={cn(
                  'relative h-9 rounded-lg text-xs font-medium transition flex flex-col items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2410C]',
                  !inMonth && 'opacity-35',
                  isSelected
                    ? 'bg-[#C2410C] text-white shadow-sm'
                    : hasAny
                      ? 'bg-[#FEF3C7] dark:bg-[#3F3A36] text-[#92400E] dark:text-[#FB923C] hover:bg-[#FDE68A] dark:hover:bg-[#44403C]'
                      : isPastDay
                        ? 'text-[#57534E]/50 dark:text-[#A8A29E]/40'
                        : 'text-[#292524] dark:text-[#FAFAF9] hover:bg-white dark:hover:bg-[#292524]'
                )}
              >
                <span>{format(day, 'd')}</span>
                {hasAny && !isSelected && (
                  <span className="w-1.5 h-1.5 rounded-full bg-[#C2410C] dark:bg-[#FB923C] mt-0.5" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold text-[#57534E] dark:text-[#A8A29E] inline-flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-[#C2410C] dark:text-[#FB923C]" />
            {format(selectedDate, 'EEE, MMM d, yyyy')}
          </span>
          <span className="text-[11px] text-[#57534E] dark:text-[#A8A29E]">
            {daySlots.filter((s) => !s.isBooked).length} open
          </span>
        </div>

        {daySlots.length === 0 ? (
          <p className="text-xs text-[#57534E] dark:text-[#A8A29E] bg-[#FEF3C7]/60 dark:bg-[#3F3A36]/60 border border-[#E7E5E4] dark:border-[#44403C] rounded-lg p-3 text-center">
            No slots on this date. Select a highlighted date above.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {daySlots.map((slot) => {
              const isSelected = selectedSlotId === slot.id;
              const isBooked = slot.isBooked;
              const isPast = new Date(`${slot.slotDate}T${slot.startTime}:00`) <= new Date();
              const disabled = isBooked || isPast;

              return (
                <button
                  key={slot.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => onSelectSlot && onSelectSlot(slot.id)}
                  className={cn(
                    'inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2410C]',
                    isSelected
                      ? 'bg-[#C2410C] border-[#C2410C] text-white shadow-sm'
                      : disabled
                        ? 'bg-[#FEF3C7]/50 dark:bg-[#3F3A36]/50 border-[#E7E5E4] dark:border-[#44403C] text-[#57534E] dark:text-[#A8A29E] line-through cursor-not-allowed opacity-60'
                        : 'bg-white dark:bg-[#292524] border-[#E7E5E4] dark:border-[#44403C] text-[#292524] dark:text-[#FAFAF9] hover:border-[#C2410C] hover:bg-[#FEF3C7] dark:hover:bg-[#3F3A36]'
                  )}
                >
                  <Clock className="w-3.5 h-3.5" />
                  {slot.startTime} – {slot.endTime}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
