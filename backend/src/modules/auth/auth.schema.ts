import { z } from 'zod';
import { emailField, nameField, passwordField } from '../users/user.schema.js';

export const registerSchema = z.strictObject({
    name: nameField,
    email: emailField,
    password: passwordField,
});

export const loginSchema = z.strictObject({
    email: emailField,
    password: z.string().min(1, 'Password is required'),
});

export const changePasswordSchema = z.strictObject({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: passwordField,
});

export type LoginInput = z.infer<typeof loginSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
