import { z } from 'zod';

export const nameField = z.string().trim().min(2, 'Name must be at least 2 characters').max(50);
export const emailField = z.string().trim().toLowerCase().pipe(z.email('Enter a valid email'));
// bcrypt only reads the first 72 characters.
export const passwordField = z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(72);
const roleField = z.enum(['user', 'admin']);

export const createUserSchema = z.strictObject({
    name: nameField,
    email: emailField,
    password: passwordField,
    role: roleField.default('user'),
});

export const updateUserSchema = z
    .strictObject({ name: nameField, email: emailField, role: roleField })
    .partial()
    .refine((input) => Object.keys(input).length > 0, 'Send at least one field to change');

export const userIdSchema = z.object({
    id: z.string().toLowerCase().regex(/^[0-9a-f]{24}$/, 'Invalid user ID'),
});

export const listUsersSchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type ListUsersInput = z.infer<typeof listUsersSchema>;
