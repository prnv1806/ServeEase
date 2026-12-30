import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(100),
  email: z.string().trim().email('Please provide a valid email address.').max(150).transform((v) => v.toLowerCase()),
  password: z.string().min(8, 'Password must be at least 8 characters.').max(128),
  phone: z.string().trim().min(7, 'Phone number must be at least 7 characters.').max(20),
  role: z.enum(['CUSTOMER', 'PROVIDER'], {
    errorMap: () => ({ message: 'Role must be either CUSTOMER or PROVIDER.' }),
  }),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Please provide a valid email address.').transform((v) => v.toLowerCase()),
  password: z.string().min(1, 'Password is required.'),
});

export const updateAccountProfileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(100),
  phone: z.string().trim().min(7, 'Phone number must be at least 7 characters.').max(20),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required.'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters.').max(128),
});
