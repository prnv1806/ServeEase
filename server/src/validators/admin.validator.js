import { z } from 'zod';

export const uuidParamSchema = z.object({
  id: z.string().uuid('Invalid ID format.'),
});

export const providerApprovalSchema = z.object({
  approvalStatus: z.enum(['APPROVED', 'REJECTED'], {
    errorMap: () => ({ message: 'approvalStatus must be APPROVED or REJECTED.' }),
  }),
  approvalNote: z.string().trim().max(500).optional(),
});

export const createCategorySchema = z.object({
  name: z.string().trim().min(2, 'Category name must be at least 2 characters.').max(80),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/, 'Slug can only contain lowercase letters, numbers, and hyphens.')
    .optional(),
  description: z.string().trim().max(500).optional().default(''),
});

export const updateCategorySchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/, 'Slug can only contain lowercase letters, numbers, and hyphens.')
    .optional(),
  description: z.string().trim().max(500).optional(),
  isActive: z.boolean().optional(),
});

export const updateUserStatusSchema = z.object({
  isActive: z.boolean(),
});

export const resolveComplaintSchema = z.object({
  status: z.enum(['IN_REVIEW', 'RESOLVED'], {
    errorMap: () => ({ message: 'Status must be IN_REVIEW or RESOLVED.' }),
  }),
  adminResolution: z.string().trim().min(5, 'Resolution note must be at least 5 characters.').max(1000).optional(),
});
