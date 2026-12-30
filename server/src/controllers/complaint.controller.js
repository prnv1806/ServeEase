import prisma from '../config/prisma.js';
import { AppError, sendSuccess } from '../utils/response.js';

export async function createComplaint(req, res, next) {
  try {
    const { bookingId, subject, description } = req.body;

    const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
    if (!booking) {
      throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found.');
    }
    if (booking.customerId !== req.user.id) {
      throw new AppError(403, 'FORBIDDEN', 'You can only file a complaint for your own booking.');
    }

    const complaint = await prisma.complaint.create({
      data: {
        bookingId,
        customerId: req.user.id,
        subject,
        description,
        status: 'OPEN',
      },
      include: {
        booking: {
          select: {
            id: true,
            status: true,
            service: { select: { title: true } },
            provider: { select: { user: { select: { name: true } } } },
          },
        },
      },
    });

    return sendSuccess(res, complaint, 201);
  } catch (err) {
    next(err);
  }
}

export async function listMyComplaints(req, res, next) {
  try {
    const complaints = await prisma.complaint.findMany({
      where: { customerId: req.user.id },
      orderBy: { createdAt: 'desc' },
      include: {
        booking: {
          select: {
            id: true,
            status: true,
            service: { select: { title: true } },
            provider: { select: { user: { select: { name: true } } } },
          },
        },
        resolvedByUser: { select: { id: true, name: true } },
      },
    });

    return sendSuccess(res, complaints);
  } catch (err) {
    next(err);
  }
}
