import prisma from '../config/prisma.js';
import { AppError, sendSuccess } from '../utils/response.js';
import {
  formatSlot,
  getTodayDateOnlyString,
  parseDateOnly,
  parseTimeOnly,
} from '../utils/dateTime.js';

export async function listOwnSlots(req, res, next) {
  try {
    const profile = await prisma.providerProfile.findUnique({
      where: { userId: req.user.id },
    });
    if (!profile) {
      throw new AppError(404, 'PROFILE_NOT_FOUND', 'Provider profile not found.');
    }

    const where = { providerId: profile.id };
    if (req.query.from || req.query.to) {
      where.slotDate = {};
      if (req.query.from) where.slotDate.gte = parseDateOnly(req.query.from);
      if (req.query.to) where.slotDate.lte = parseDateOnly(req.query.to);
    }

    const slots = await prisma.availabilitySlot.findMany({
      where,
      orderBy: [{ slotDate: 'asc' }, { startTime: 'asc' }],
    });

    return sendSuccess(res, slots.map(formatSlot));
  } catch (err) {
    next(err);
  }
}

export async function createOwnSlot(req, res, next) {
  try {
    const { slotDate, startTime, endTime } = req.body;
    const profile = await prisma.providerProfile.findUnique({
      where: { userId: req.user.id },
    });
    if (!profile) {
      throw new AppError(404, 'PROFILE_NOT_FOUND', 'Provider profile not found.');
    }

    const todayStr = getTodayDateOnlyString();
    if (slotDate < todayStr) {
      throw new AppError(400, 'PAST_SLOT_DATE', 'Slot date cannot be in the past.');
    }

    const parsedDate = parseDateOnly(slotDate);
    const parsedStart = parseTimeOnly(startTime);
    const parsedEnd = parseTimeOnly(endTime);

    // Check overlapping slots for same provider on same date:
    // existing.startTime < newEnd AND existing.endTime > newStart
    const overlapping = await prisma.availabilitySlot.findFirst({
      where: {
        providerId: profile.id,
        slotDate: parsedDate,
        startTime: { lt: parsedEnd },
        endTime: { gt: parsedStart },
      },
    });

    if (overlapping) {
      throw new AppError(
        409,
        'SLOT_OVERLAP',
        'This time window overlaps with an existing availability slot.'
      );
    }

    const created = await prisma.availabilitySlot.create({
      data: {
        providerId: profile.id,
        slotDate: parsedDate,
        startTime: parsedStart,
        endTime: parsedEnd,
      },
    });

    return sendSuccess(res, formatSlot(created), 201);
  } catch (err) {
    next(err);
  }
}

export async function deleteOwnSlot(req, res, next) {
  try {
    const { slotId } = req.params;
    const profile = await prisma.providerProfile.findUnique({
      where: { userId: req.user.id },
    });
    if (!profile) {
      throw new AppError(404, 'PROFILE_NOT_FOUND', 'Provider profile not found.');
    }

    const slot = await prisma.availabilitySlot.findUnique({ where: { id: slotId } });
    if (!slot) {
      throw new AppError(404, 'SLOT_NOT_FOUND', 'Availability slot not found.');
    }
    if (slot.providerId !== profile.id) {
      throw new AppError(403, 'FORBIDDEN', 'You can only delete your own availability slots.');
    }
    if (slot.isBooked) {
      throw new AppError(409, 'SLOT_BOOKED', 'Cannot delete a slot that has an active booking.');
    }

    await prisma.availabilitySlot.delete({ where: { id: slotId } });
    return sendSuccess(res, { id: slotId, deleted: true });
  } catch (err) {
    next(err);
  }
}

export async function bulkCreateOwnSlots(req, res, next) {
  try {
    const profile = await prisma.providerProfile.findUnique({
      where: { userId: req.user.id },
    });
    if (!profile) {
      throw new AppError(404, 'PROFILE_NOT_FOUND', 'Provider profile not found.');
    }

    const todayStr = getTodayDateOnlyString();
    const created = [];
    const skipped = [];

    for (const item of req.body.slots) {
      if (item.slotDate < todayStr) {
        skipped.push({ ...item, reason: 'Date is in the past' });
        continue;
      }
      const parsedDate = parseDateOnly(item.slotDate);
      const parsedStart = parseTimeOnly(item.startTime);
      const parsedEnd = parseTimeOnly(item.endTime);

      const overlapping = await prisma.availabilitySlot.findFirst({
        where: {
          providerId: profile.id,
          slotDate: parsedDate,
          startTime: { lt: parsedEnd },
          endTime: { gt: parsedStart },
        },
      });
      if (overlapping) {
        skipped.push({ ...item, reason: 'Overlaps existing slot' });
        continue;
      }

      const row = await prisma.availabilitySlot.create({
        data: {
          providerId: profile.id,
          slotDate: parsedDate,
          startTime: parsedStart,
          endTime: parsedEnd,
        },
      });
      created.push(formatSlot(row));
    }

    return sendSuccess(res, { created, skipped }, 201);
  } catch (err) {
    next(err);
  }
}
