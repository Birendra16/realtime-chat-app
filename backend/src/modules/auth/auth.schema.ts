import { z } from 'zod';
import { emailField, nameField, passwordField, textField } from '../users/user.schema.js';

export const registerSchema = z.strictObject({
    name: nameField,
    email: emailField,
    password: passwordField,
});

export const loginSchema = z.strictObject({
    email: emailField,
    password: textField('Password').min(1, 'Password is required'),
});

export const changePasswordSchema = z.strictObject({
    currentPassword: textField('Current password').min(1, 'Current password is required'),
    newPassword: passwordField,
});

export type LoginInput = z.infer<typeof loginSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
