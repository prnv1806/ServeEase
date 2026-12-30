import { z } from 'zod';

export const createReviewSchema = z.object({
  bookingId: z.string().uuid('Valid bookingId is required.'),
  rating: z.coerce.number().int().min(1, 'Rating must be between 1 and 5.').max(5, 'Rating must be between 1 and 5.'),
  comment: z.string().trim().min(3, 'Comment must be at least 3 characters.').max(1000),
});

export const createComplaintSchema = z.object({
  bookingId: z.string().uuid('Valid bookingId is required.'),
  subject: z.string().trim().min(3, 'Subject must be at least 3 characters.').max(150),
  description: z.string().trim().min(10, 'Description must be at least 10 characters.').max(1500),
});
