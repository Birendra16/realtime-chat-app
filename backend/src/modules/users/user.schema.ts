import { z } from 'zod';

const NAME_PATTERN = /^(?!.*[\u115f\u1160\u3164\uffa0])\p{L}[\p{L}\p{M}\p{Join_Control} '’.-]*$/u;
const PASSWORD_PATTERN = /^(?=.*\p{L})(?=.*\p{N})/su;

export const textField = (label: string) =>
    z.string({
        error: ({ input }) => `${label} ${input === undefined ? 'is required' : 'must be text'}`,
    });

export const nameField = textField('Name')
    .trim()
    .min(1, { error: 'Name is required', abort: true })
    .min(2, 'Name must be at least 2 characters')
    .max(50, 'Name must be at most 50 characters')
    .regex(NAME_PATTERN, "Name can only have letters, spaces, ' - and .");

export const emailField = textField('Email')
    .trim()
    .min(1, 'Email is required')
    .max(254, 'Email must be at most 254 characters')
    .toLowerCase()
    .pipe(z.email('Enter a valid email'));

export const passwordField = textField('Password')
    .min(1, { error: 'Password is required', abort: true })
    .min(8, 'Password must be at least 8 characters')
    .regex(PASSWORD_PATTERN, 'Password must have a letter and a number')
    .refine((password) => Buffer.byteLength(password) <= 72, 'Password is too long');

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
