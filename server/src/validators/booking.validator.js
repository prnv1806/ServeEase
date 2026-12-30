import { z } from 'zod';

export const createBookingSchema = z.object({
  providerId: z.string().uuid('Valid providerId is required.'),
  serviceId: z.string().uuid('Valid serviceId is required.'),
  slotId: z.string().uuid('Valid slotId is required.'),
  serviceAddress: z.string().trim().min(5, 'Service address must be at least 5 characters.').max(500),
  notes: z.string().trim().max(1000).optional(),
});

export const updateBookingStatusSchema = z.object({
  status: z.enum(['ACCEPTED', 'REJECTED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'], {
    errorMap: () => ({ message: 'Invalid target booking status.' }),
  }),
  reason: z.string().trim().max(500).optional(),
});

export const createMessageSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, 'Message cannot be empty.')
    .max(2000, 'Message cannot exceed 2000 characters.'),
});
