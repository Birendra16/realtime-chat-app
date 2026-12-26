import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useId, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '../../components/Button';
import { Field } from '../../components/Field';
import { api } from '../../lib/api';
import { emailField, nameField, passwordField, showServerErrors } from '../../lib/forms';
import type { User } from '../../lib/types';

const editSchema = z.object({
    name: nameField,
    email: emailField,
    password: z.string(),
    role: z.enum(['user', 'admin']),
});
const createSchema = editSchema.extend({ password: passwordField });

type UserForm = z.infer<typeof editSchema>;

interface UserDialogProps {
    user?: User;
    isSelf: boolean;
    onClose: () => void;
    onSaved: (user: User) => void;
}

export function UserDialog({ user, isSelf, onClose, onSaved }: UserDialogProps) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const roleId = useId();
    const { register, handleSubmit, setError, formState } = useForm<UserForm>({
        resolver: zodResolver(user ? editSchema : createSchema),
        defaultValues: {
            name: user?.name ?? '',
            email: user?.email ?? '',
            password: '',
            role: user?.role ?? 'user',
        },
    });
    const { errors, isSubmitting, dirtyFields } = formState;

    useEffect(() => {
        if (!dialogRef.current?.open) dialogRef.current?.showModal();
    }, []);

    const submit = handleSubmit(async (input) => {
        try {
            if (user) {
                const changes = Object.fromEntries(
                    Object.entries(input).filter(([name]) => dirtyFields[name as keyof UserForm]),
                );
                if (Object.keys(changes).length === 0) return onClose();
                onSaved((await api<User>('PATCH', `/users/${user.id}`, changes)).data);
            } else {
                onSaved((await api<User>('POST', '/users', input)).data);
            }
        } catch (error) {
            showServerErrors(error, ['name', 'email', 'password', 'role'], setError);
        }
    });

    return (
        <dialog
            ref={dialogRef}
            onClose={onClose}
            className="m-auto w-full max-w-sm rounded-xl border border-line bg-panel p-6 text-ink backdrop:bg-black/50"
        >
            <h2 className="mb-4 text-lg font-bold">{user ? 'Edit user' : 'Add user'}</h2>
            <form onSubmit={submit} noValidate className="space-y-4">
                <Field
                    required
                    label="Name"
                    placeholder="Full name"
                    error={errors.name?.message}
                    {...register('name')}
                />
                <Field
                    required
                    label="Email"
                    placeholder="name@example.com"
                    type="email"
                    error={errors.email?.message}
                    {...register('email')}
                />
                {!user && (
                    <Field
                        required
                        label="Password"
                        placeholder="Create a password"
                        hint="8 or more characters, with a letter and a number"
                        type="password"
                        autoComplete="new-password"
                        error={errors.password?.message}
                        {...register('password')}
                    />
                )}
                {!isSelf && (
                    <div>
                        <label htmlFor={roleId} className="mb-1 block text-sm font-medium">
                            Role
                        </label>
                        <select
                            id={roleId}
                            className="w-full rounded-lg border border-line bg-panel px-3 py-2"
                            {...register('role')}
                        >
                            <option value="user">User</option>
                            <option value="admin">Admin</option>
                        </select>
                    </div>
                )}
                {errors.root && (
                    <p role="alert" className="text-sm text-danger">
                        {errors.root.message}
                    </p>
                )}
                <div className="flex justify-end gap-2">
                    <Button look="plain" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button type="submit" disabled={isSubmitting}>
                        {isSubmitting ? 'Saving…' : 'Save'}
                    </Button>
                </div>
            </form>
        </dialog>
    );
}
