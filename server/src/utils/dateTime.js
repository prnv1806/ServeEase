export function parseDateOnly(dateStr) {
  return new Date(`${dateStr}T00:00:00.000Z`);
}

export function parseTimeOnly(timeStr) {
  const normalized = timeStr.length === 5 ? `${timeStr}:00` : timeStr;
  return new Date(`1970-01-01T${normalized}.000Z`);
}

export function formatDateOnly(date) {
  const d = new Date(date);
  const yyyy = d.getUTCFullYear();
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(d.getUTCDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function formatTimeOnly(date) {
  const d = new Date(date);
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const min = String(d.getUTCMinutes()).padStart(2, '0');
  return `${hh}:${min}`;
}

export function formatSlot(slot) {
  if (!slot) return null;
  return {
    id: slot.id,
    providerId: slot.providerId,
    slotDate: formatDateOnly(slot.slotDate),
    startTime: formatTimeOnly(slot.startTime),
    endTime: formatTimeOnly(slot.endTime),
    isBooked: slot.isBooked,
    createdAt: slot.createdAt,
  };
}

export function getSlotStartTimestamp(slotDate, startTime) {
  const dateStr = formatDateOnly(slotDate);
  const timeStr = formatTimeOnly(startTime);
  return new Date(`${dateStr}T${timeStr}:00`);
}

export function getTodayDateOnlyString() {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}
