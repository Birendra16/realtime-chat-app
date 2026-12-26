import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { z } from 'zod';
import { ApiError, getErrorMessage } from './api';

z.config({ jitless: true });

// The backend checks the same rules in modules/users/user.schema.ts. Change both together.
// Letters from any language, so राम and José are allowed. Nepali keyboards can
// also add invisible characters (Join_Control) inside a word.
const NAME_PATTERN = /^(?!.*[\u115f\u1160\u3164\uffa0])\p{L}[\p{L}\p{M}\p{Join_Control} '’.-]*$/u;
const PASSWORD_PATTERN = /^(?=.*\p{L})(?=.*\p{N})/su;

export const nameField = z
    .string()
    .trim()
    .min(1, { error: 'Name is required', abort: true })
    .min(2, 'Name must be at least 2 characters')
    .max(50, 'Name must be at most 50 characters')
    .regex(NAME_PATTERN, "Name can only have letters, spaces, ' - and .");

export const emailField = z
    .string()
    .trim()
    .min(1, 'Email is required')
    .max(254, 'Email must be at most 254 characters')
    .pipe(z.email('Enter a valid email'));

// bcrypt ignores everything after 72 bytes. An English letter is 1 byte, a Nepali letter is 3.
export const passwordField = z
    .string()
    .min(1, { error: 'Password is required', abort: true })
    .min(8, 'Password must be at least 8 characters')
    .regex(PASSWORD_PATTERN, 'Password must have a letter and a number')
    .refine((password) => new TextEncoder().encode(password).length <= 72, 'Password is too long');

export function showServerErrors<T extends FieldValues>(
    error: unknown,
    fields: Path<T>[],
    setError: UseFormSetError<T>,
): void {
    const known = (error instanceof ApiError ? error.errors : []).filter(({ field }) =>
        fields.some((name) => name === field),
    );

    for (const { field, message } of known) setError(field as Path<T>, { message });
    if (known.length === 0) setError('root', { message: getErrorMessage(error) });
}
