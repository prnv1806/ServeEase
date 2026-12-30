import prisma from '../config/prisma.js';
import { AppError, sendSuccess } from '../utils/response.js';

export async function createReview(req, res, next) {
  try {
    const { bookingId, rating, comment } = req.body;

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: { review: true },
    });

    if (!booking) {
      throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found.');
    }

    if (booking.customerId !== req.user.id) {
      throw new AppError(403, 'FORBIDDEN', 'You can only review your own bookings.');
    }

    if (booking.status !== 'COMPLETED') {
      throw new AppError(400, 'BOOKING_NOT_COMPLETED', 'Only completed bookings can be reviewed.');
    }

    if (booking.review) {
      throw new AppError(409, 'REVIEW_EXISTS', 'A review has already been submitted for this booking.');
    }

    const review = await prisma.$transaction(async (tx) => {
      const created = await tx.review.create({
        data: {
          bookingId,
          customerId: req.user.id,
          providerId: booking.providerId,
          rating,
          comment,
        },
        include: {
          customer: { select: { id: true, name: true } },
        },
      });

      const agg = await tx.review.aggregate({
        where: { providerId: booking.providerId },
        _avg: { rating: true },
        _count: { rating: true },
      });

      await tx.providerProfile.update({
        where: { id: booking.providerId },
        data: {
          averageRating: Number((agg._avg.rating ?? 0).toFixed(2)),
          totalReviews: agg._count.rating,
        },
      });

      return created;
    });

    return sendSuccess(res, review, 201);
  } catch (err) {
    if (err?.code === 'P2002') {
      return next(new AppError(409, 'REVIEW_EXISTS', 'A review has already been submitted for this booking.'));
    }
    next(err);
  }
}
