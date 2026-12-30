import prisma from '../config/prisma.js';
import { AppError, buildPaginationMeta } from '../utils/response.js';
import { formatSlot, getSlotStartTimestamp } from '../utils/dateTime.js';
import { sendSms } from './smsService.js';
import { getIo } from '../config/socket.js';

const ALLOWED_TRANSITIONS = {
  REQUESTED: ['ACCEPTED', 'REJECTED', 'CANCELLED'],
  ACCEPTED: ['IN_PROGRESS', 'CANCELLED'],
  IN_PROGRESS: ['COMPLETED'],
  COMPLETED: [],
  REJECTED: [],
  CANCELLED: [],
};

const TWO_HOURS_MS = 2 * 60 * 60 * 1000;

function formatBooking(booking) {
  if (!booking) return null;
  return {
    ...booking,
    slot: booking.slot ? formatSlot(booking.slot) : undefined,
  };
}

export async function createBooking(customerId, { providerId, serviceId, slotId, serviceAddress, notes }) {
  const provider = await prisma.providerProfile.findUnique({
    where: { id: providerId },
    include: { user: { select: { id: true, name: true, isActive: true } } },
  });

  if (!provider || !provider.user.isActive || provider.approvalStatus !== 'APPROVED') {
    throw new AppError(400, 'PROVIDER_NOT_AVAILABLE', 'Selected provider is not approved or unavailable.');
  }

  const service = await prisma.service.findUnique({ where: { id: serviceId } });
  if (!service || !service.isActive || service.providerId !== providerId) {
    throw new AppError(400, 'INVALID_SERVICE', 'Selected service does not belong to this provider or is inactive.');
  }

  const slot = await prisma.availabilitySlot.findUnique({ where: { id: slotId } });
  if (!slot || slot.providerId !== providerId) {
    throw new AppError(400, 'INVALID_SLOT', 'Selected time slot does not belong to this provider.');
  }

  if (slot.isBooked) {
    throw new AppError(409, 'SLOT_CONFLICT', 'This time slot is already booked.');
  }

  const slotStart = getSlotStartTimestamp(slot.slotDate, slot.startTime);
  if (slotStart <= new Date()) {
    throw new AppError(400, 'PAST_SLOT', 'Cannot book a time slot in the past.');
  }

  const booking = await prisma.$transaction(async (tx) => {
    const created = await tx.booking.create({
      data: {
        customerId,
        providerId,
        serviceId,
        slotId,
        status: 'REQUESTED',
        serviceAddress,
        notes: notes || null,
        priceSnapshot: service.price,
        paymentMethod: 'PAY_AFTER_SERVICE',
      },
      include: {
        customer: { select: { id: true, name: true, email: true, phone: true } },
        provider: {
          include: { user: { select: { id: true, name: true, phone: true } } },
        },
        service: { include: { category: { select: { id: true, name: true } } } },
        slot: true,
      },
    });

    await tx.bookingStatusHistory.create({
      data: {
        bookingId: created.id,
        fromStatus: null,
        toStatus: 'REQUESTED',
        changedBy: customerId,
        note: 'Booking requested by customer',
      },
    });

    await tx.notification.create({
      data: {
        userId: provider.user.id,
        bookingId: created.id,
        title: 'New Booking Request',
        message: `${created.customer.name} requested ${service.title} on ${formatSlot(slot).slotDate} (${formatSlot(slot).startTime}–${formatSlot(slot).endTime}).`,
      },
    });

    return created;
  });

  return formatBooking(booking);
}

export async function listUserBookings(user, { status, page = 1, limit = 10 }) {
  const skip = (page - 1) * limit;
  const where = {};

  if (user.role === 'CUSTOMER') {
    where.customerId = user.id;
  } else if (user.role === 'PROVIDER') {
    if (!user.providerProfile) {
      throw new AppError(404, 'PROFILE_NOT_FOUND', 'Provider profile not found.');
    }
    where.providerId = user.providerProfile.id;
  }

  if (status && ['REQUESTED', 'ACCEPTED', 'IN_PROGRESS', 'COMPLETED', 'REJECTED', 'CANCELLED'].includes(status)) {
    where.status = status;
  }

  const [bookings, total] = await Promise.all([
    prisma.booking.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        customer: { select: { id: true, name: true, email: true, phone: true } },
        provider: {
          include: { user: { select: { id: true, name: true, phone: true } } },
        },
        service: { include: { category: { select: { id: true, name: true } } } },
        slot: true,
        review: true,
      },
    }),
    prisma.booking.count({ where }),
  ]);

  return {
    items: bookings.map(formatBooking),
    meta: buildPaginationMeta(page, limit, total),
  };
}

export async function getBookingDetail(bookingId, user) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: {
      customer: { select: { id: true, name: true, email: true, phone: true } },
      provider: {
        include: { user: { select: { id: true, name: true, email: true, phone: true } } },
      },
      service: { include: { category: { select: { id: true, name: true } } } },
      slot: true,
      review: {
        include: { customer: { select: { id: true, name: true } } },
      },
      statusHistory: {
        orderBy: { createdAt: 'asc' },
        include: {
          changedByUser: { select: { id: true, name: true, role: true } },
        },
      },
    },
  });

  if (!booking) {
    throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found.');
  }

  const isOwnerCustomer = user.role === 'CUSTOMER' && booking.customerId === user.id;
  const isAssignedProvider =
    user.role === 'PROVIDER' && user.providerProfile?.id === booking.providerId;
  const isAdmin = user.role === 'ADMIN';

  if (!isOwnerCustomer && !isAssignedProvider && !isAdmin) {
    throw new AppError(403, 'FORBIDDEN', 'You do not have access to this booking.');
  }

  return formatBooking(booking);
}

export async function updateBookingStatus(bookingId, user, { status: targetStatus, reason }) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: {
      customer: { select: { id: true, name: true, phone: true } },
      provider: { include: { user: { select: { id: true, name: true } } } },
      service: { select: { id: true, title: true } },
      slot: true,
    },
  });

  if (!booking) {
    throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found.');
  }

  const isOwnerCustomer = user.role === 'CUSTOMER' && booking.customerId === user.id;
  const isAssignedProvider =
    user.role === 'PROVIDER' && user.providerProfile?.id === booking.providerId;
  const isAdmin = user.role === 'ADMIN';

  if (!isOwnerCustomer && !isAssignedProvider && !isAdmin) {
    throw new AppError(403, 'FORBIDDEN', 'You do not have permission to update this booking.');
  }

  // If target is ACCEPTED and the slot is already booked (including if this request was just
  // auto-rejected by a racing acceptance on the same slot), return 409 Conflict deterministically.
  if (targetStatus === 'ACCEPTED' && booking.slot?.isBooked) {
    throw new AppError(409, 'SLOT_CONFLICT', 'Slot already booked by another accepted request.');
  }

  // Enforce strict state machine
  const allowedNext = ALLOWED_TRANSITIONS[booking.status] || [];
  if (!allowedNext.includes(targetStatus)) {
    throw new AppError(
      400,
      'INVALID_STATUS_TRANSITION',
      `Cannot transition booking from ${booking.status} to ${targetStatus}.`
    );
  }

  // Enforce role permissions per transition
  if (['ACCEPTED', 'REJECTED', 'IN_PROGRESS', 'COMPLETED'].includes(targetStatus)) {
    if (!isAssignedProvider) {
      throw new AppError(403, 'FORBIDDEN', 'Only the assigned provider can perform this action.');
    }
    if (targetStatus === 'ACCEPTED' && booking.provider.approvalStatus !== 'APPROVED') {
      throw new AppError(403, 'PROVIDER_NOT_APPROVED', 'Your provider account must be approved to accept bookings.');
    }
  }

  if (targetStatus === 'CANCELLED') {
    if (booking.status === 'REQUESTED' && !isOwnerCustomer && !isAdmin) {
      throw new AppError(403, 'FORBIDDEN', 'Providers must reject rather than cancel a requested booking.');
    }

    if (booking.status === 'ACCEPTED') {
      if (isOwnerCustomer) {
        const slotStart = getSlotStartTimestamp(booking.slot.slotDate, booking.slot.startTime);
        if (slotStart.getTime() - Date.now() < TWO_HOURS_MS) {
          throw new AppError(
            400,
            'CANCELLATION_WINDOW_EXPIRED',
            'Customers cannot cancel an accepted booking within 2 hours of the slot start time.'
          );
        }
      } else if ((isAssignedProvider || isAdmin) && (!reason || reason.trim().length < 5)) {
        throw new AppError(
          400,
          'REASON_REQUIRED',
          'A cancellation reason of at least 5 characters is required.'
        );
      }
    }
  }

  // Critical concurrency path: REQUESTED -> ACCEPTED
  if (targetStatus === 'ACCEPTED') {
    try {
      const updated = await prisma.$transaction(async (tx) => {
        // 1. Row-level lock on target availability_slots row
        const lockedSlots = await tx.$queryRaw`
          SELECT id, is_booked, provider_id, slot_date, start_time, end_time
          FROM availability_slots
          WHERE id = ${booking.slotId}::uuid
          FOR UPDATE
        `;

        const lockedSlot = lockedSlots[0];
        if (!lockedSlot || lockedSlot.is_booked) {
          throw new AppError(409, 'SLOT_CONFLICT', 'Slot already booked by another accepted request.');
        }

        // Lock current booking row to verify it wasn't concurrently accepted or rejected
        const lockedBookings = await tx.$queryRaw`
          SELECT id, status
          FROM bookings
          WHERE id = ${bookingId}::uuid
          FOR UPDATE
        `;
        if (!lockedBookings[0] || lockedBookings[0].status !== 'REQUESTED') {
          throw new AppError(409, 'SLOT_CONFLICT', 'This booking request is no longer pending.');
        }

        // 2. Check for overlapping ACCEPTED / IN_PROGRESS bookings for same provider on same date
        const overlapping = await tx.$queryRaw`
          SELECT b.id
          FROM bookings b
          JOIN availability_slots s ON b.slot_id = s.id
          JOIN availability_slots target ON target.id = ${booking.slotId}::uuid
          WHERE b.provider_id = ${booking.providerId}::uuid
            AND b.id <> ${bookingId}::uuid
            AND b.status IN ('ACCEPTED', 'IN_PROGRESS')
            AND s.slot_date = target.slot_date
            AND (s.start_time < target.end_time AND s.end_time > target.start_time)
          LIMIT 1
        `;
        if (overlapping.length > 0) {
          throw new AppError(
            409,
            'SLOT_CONFLICT',
            'You already have an overlapping accepted booking during this time window.'
          );
        }

        // 3a. Update target booking to ACCEPTED
        const acceptedBooking = await tx.booking.update({
          where: { id: bookingId },
          data: { status: 'ACCEPTED' },
          include: {
            customer: { select: { id: true, name: true, email: true, phone: true } },
            provider: { include: { user: { select: { id: true, name: true, phone: true } } } },
            service: { include: { category: { select: { id: true, name: true } } } },
            slot: true,
          },
        });

        // 3b. Mark slot as booked
        await tx.availabilitySlot.update({
          where: { id: booking.slotId },
          data: { isBooked: true },
        });

        // 3c. Auto-reject competing REQUESTED bookings on same slot_id
        const competing = await tx.booking.findMany({
          where: {
            slotId: booking.slotId,
            id: { not: bookingId },
            status: 'REQUESTED',
          },
          select: { id: true, customerId: true },
        });

        if (competing.length > 0) {
          await tx.booking.updateMany({
            where: {
              id: { in: competing.map((c) => c.id) },
            },
            data: { status: 'REJECTED' },
          });

          await tx.bookingStatusHistory.createMany({
            data: competing.map((c) => ({
              bookingId: c.id,
              fromStatus: 'REQUESTED',
              toStatus: 'REJECTED',
              changedBy: user.id,
              note: 'Slot accepted for another booking',
            })),
          });

          await tx.notification.createMany({
            data: competing.map((c) => ({
              userId: c.customerId,
              bookingId: c.id,
              title: 'Booking Request Declined',
              message: `Your request for ${booking.service.title} was declined because the slot was accepted for another booking.`,
            })),
          });
        }

        // 3d. Record history & notify accepted customer
        await tx.bookingStatusHistory.create({
          data: {
            bookingId,
            fromStatus: 'REQUESTED',
            toStatus: 'ACCEPTED',
            changedBy: user.id,
            note: reason || 'Accepted by provider',
          },
        });

        await tx.notification.create({
          data: {
            userId: booking.customerId,
            bookingId,
            title: 'Booking Accepted',
            message: `${booking.provider.user.name} accepted your booking for ${booking.service.title}.`,
          },
        });

        return acceptedBooking;
      });

      void sendSms(
        booking.customer?.phone,
        `ServeEase: Your booking for ${booking.service.title} with ${booking.provider.user.name} has been ACCEPTED!`
      );

      return formatBooking(updated);
    } catch (err) {
      if (err instanceof AppError) throw err;
      if (err?.code === 'P2002' || err?.code === '23505' || err?.meta?.code === '23505') {
        throw new AppError(409, 'SLOT_CONFLICT', 'Slot already booked by another accepted request.');
      }
      throw err;
    }
  }

  // All other transitions (REJECTED, IN_PROGRESS, COMPLETED, CANCELLED)
  const updated = await prisma.$transaction(async (tx) => {
    const updateData = { status: targetStatus };
    if (targetStatus === 'CANCELLED') {
      updateData.cancellationReason = reason || 'Cancelled by user';
    }

    const saved = await tx.booking.update({
      where: { id: bookingId },
      data: updateData,
      include: {
        customer: { select: { id: true, name: true, email: true, phone: true } },
        provider: { include: { user: { select: { id: true, name: true, phone: true } } } },
        service: { include: { category: { select: { id: true, name: true } } } },
        slot: true,
      },
    });

    // Release slot if cancelling an ACCEPTED booking
    if (booking.status === 'ACCEPTED' && targetStatus === 'CANCELLED') {
      await tx.availabilitySlot.update({
        where: { id: booking.slotId },
        data: { isBooked: false },
      });
    }

    const defaultNoteMap = {
      REJECTED: 'Rejected by provider',
      IN_PROGRESS: 'Provider arrived and started work',
      COMPLETED: 'Service completed; pay after service',
      CANCELLED: reason || `Cancelled by ${user.role.toLowerCase()}`,
    };

    await tx.bookingStatusHistory.create({
      data: {
        bookingId,
        fromStatus: booking.status,
        toStatus: targetStatus,
        changedBy: user.id,
        note: reason || defaultNoteMap[targetStatus],
      },
    });

    // Notifications
    if (targetStatus === 'REJECTED') {
      await tx.notification.create({
        data: {
          userId: booking.customerId,
          bookingId,
          title: 'Booking Rejected',
          message: `${booking.provider.user.name} declined your booking request for ${booking.service.title}.${reason ? ` Reason: ${reason}` : ''}`,
        },
      });
    } else if (targetStatus === 'IN_PROGRESS') {
      await tx.notification.create({
        data: {
          userId: booking.customerId,
          bookingId,
          title: 'Service In Progress',
          message: `${booking.provider.user.name} has started work on ${booking.service.title}.`,
        },
      });
    } else if (targetStatus === 'COMPLETED') {
      await tx.notification.create({
        data: {
          userId: booking.customerId,
          bookingId,
          title: 'Service Completed',
          message: 'Service completed — Pay after service and leave a review.',
        },
      });
    } else if (targetStatus === 'CANCELLED') {
      if (isOwnerCustomer) {
        await tx.notification.create({
          data: {
            userId: booking.provider.user.id,
            bookingId,
            title: 'Booking Cancelled by Customer',
            message: `${booking.customer.name} cancelled the booking for ${booking.service.title}.${reason ? ` Reason: ${reason}` : ''}`,
          },
        });
      } else if (isAssignedProvider) {
        await tx.notification.create({
          data: {
            userId: booking.customerId,
            bookingId,
            title: 'Booking Cancelled by Provider',
            message: `${booking.provider.user.name} cancelled your booking for ${booking.service.title}. Reason: ${reason}`,
          },
        });
      } else if (isAdmin) {
        await tx.notification.createMany({
          data: [
            {
              userId: booking.customerId,
              bookingId,
              title: 'Booking Cancelled by Admin',
              message: `Your booking for ${booking.service.title} was cancelled by Admin.${reason ? ` Reason: ${reason}` : ''}`,
            },
            {
              userId: booking.provider.user.id,
              bookingId,
              title: 'Booking Cancelled by Admin',
              message: `Booking for ${booking.service.title} was cancelled by Admin.${reason ? ` Reason: ${reason}` : ''}`,
            },
          ],
        });
      }
    }

    return saved;
  });

  if (targetStatus === 'IN_PROGRESS') {
    void sendSms(
      booking.customer?.phone,
      `ServeEase: ${booking.provider.user.name} is on the way / started work for your ${booking.service.title} booking.`
    );
  } else if (targetStatus === 'COMPLETED') {
    void sendSms(
      booking.customer?.phone,
      `ServeEase: Your ${booking.service.title} service with ${booking.provider.user.name} is COMPLETED. Pay after service and leave a review!`
    );
  }

  return formatBooking(updated);
}

async function assertBookingChatParticipant(bookingId, user) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    select: { id: true, customerId: true, providerId: true },
  });

  if (!booking) {
    throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found.');
  }

  const isCustomer = booking.customerId === user.id;
  const isProvider = Boolean(user.providerProfile && user.providerProfile.id === booking.providerId);

  if (!isCustomer && !isProvider) {
    throw new AppError(403, 'FORBIDDEN', 'Only the booking customer or assigned provider can access booking chat.');
  }

  return booking;
}

export async function listBookingMessages(bookingId, user) {
  await assertBookingChatParticipant(bookingId, user);

  return prisma.message.findMany({
    where: { bookingId },
    orderBy: { createdAt: 'asc' },
    include: {
      sender: { select: { id: true, name: true, role: true } },
    },
  });
}

export async function createBookingMessage(bookingId, user, { content }) {
  await assertBookingChatParticipant(bookingId, user);

  const message = await prisma.message.create({
    data: {
      bookingId,
      senderId: user.id,
      content: content.trim(),
    },
    include: {
      sender: { select: { id: true, name: true, role: true } },
    },
  });

  const io = getIo();
  if (io) {
    io.to(`booking_${bookingId}`).emit('receive_message', message);
  }

  return message;
}
