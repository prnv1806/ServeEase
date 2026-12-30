import { z } from 'zod';

const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;
const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const updateProfileSchema = z.object({
  bio: z.string().trim().min(10, 'Bio must be at least 10 characters.').max(1500),
  experienceYears: z.coerce.number().int().min(0).max(60),
  serviceAreas: z
    .array(z.string().trim().min(2).max(80))
    .min(1, 'At least one service area is required.')
    .max(20),
});

export const createServiceSchema = z.object({
  categoryId: z.string().uuid('Valid categoryId is required.'),
  title: z.string().trim().min(3, 'Title must be at least 3 characters.').max(120),
  description: z.string().trim().min(5, 'Description must be at least 5 characters.').max(1000),
  price: z.coerce.number().positive('Price must be greater than 0.').max(1000000),
  durationMinutes: z.coerce.number().int().min(15).max(480).default(60),
});

export const updateServiceSchema = z.object({
  categoryId: z.string().uuid().optional(),
  title: z.string().trim().min(3).max(120).optional(),
  description: z.string().trim().min(5).max(1000).optional(),
  price: z.coerce.number().positive('Price must be greater than 0.').max(1000000).optional(),
  durationMinutes: z.coerce.number().int().min(15).max(480).optional(),
  isActive: z.boolean().optional(),
});

export const serviceIdParamSchema = z.object({
  serviceId: z.string().uuid('Invalid service ID.'),
});

export const createSlotSchema = z
  .object({
    slotDate: z.string().regex(dateRegex, 'slotDate must be in YYYY-MM-DD format.'),
    startTime: z.string().regex(timeRegex, 'startTime must be in HH:MM (24-hour) format.'),
    endTime: z.string().regex(timeRegex, 'endTime must be in HH:MM (24-hour) format.'),
  })
  .refine((data) => data.endTime > data.startTime, {
    message: 'endTime must be later than startTime.',
    path: ['endTime'],
  });

export const slotIdParamSchema = z.object({
  slotId: z.string().uuid('Invalid slot ID.'),
});

export const bulkCreateSlotsSchema = z.object({
  slots: z
    .array(
      z
        .object({
          slotDate: z.string().regex(dateRegex, 'slotDate must be in YYYY-MM-DD format.'),
          startTime: z.string().regex(timeRegex, 'startTime must be in HH:MM (24-hour) format.'),
          endTime: z.string().regex(timeRegex, 'endTime must be in HH:MM (24-hour) format.'),
        })
        .refine((data) => data.endTime > data.startTime, {
          message: 'endTime must be later than startTime.',
          path: ['endTime'],
        })
    )
    .min(1, 'At least one slot is required.')
    .max(30, 'Maximum 30 slots can be created at once.'),
});
