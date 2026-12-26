import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router';
import { z } from 'zod';
import { Button } from '../../components/Button';
import { Field } from '../../components/Field';
import { emailField, nameField, passwordField, showServerErrors } from '../../lib/forms';
import { AuthCard } from './AuthCard';
import { type RegisterInput, useAuth } from './auth-context';

const registerSchema = z.object({
    name: nameField,
    email: emailField,
    password: passwordField,
});

export function RegisterPage() {
    const { register: createAccount } = useAuth();
    const { register, handleSubmit, setError, formState } = useForm<RegisterInput>({
        resolver: zodResolver(registerSchema),
    });
    const { errors, isSubmitting } = formState;

    const submit = handleSubmit(async (input) => {
        try {
            await createAccount(input);
        } catch (error) {
            showServerErrors(error, ['name', 'email', 'password'], setError);
        }
    });

    return (
        <AuthCard title="Create your account" subtitle="Sign up to join the chat">
            <form onSubmit={submit} noValidate className="space-y-4">
                <Field
                    required
                    label="Name"
                    placeholder="Your full name"
                    autoComplete="name"
                    error={errors.name?.message}
                    {...register('name')}
                />
                <Field
                    required
                    label="Email"
                    placeholder="name@example.com"
                    type="email"
                    autoComplete="email"
                    error={errors.email?.message}
                    {...register('email')}
                />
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
                {errors.root && (
                    <p role="alert" className="text-sm text-danger">
                        {errors.root.message}
                    </p>
                )}
                <Button type="submit" disabled={isSubmitting} className="w-full">
                    {isSubmitting ? 'Creating account…' : 'Create account'}
                </Button>
            </form>
            <p className="mt-6 text-center text-sm text-muted">
                Already have an account?{' '}
                <Link to="/login" className="font-semibold text-accent underline">
                    Log in
                </Link>
            </p>
        </AuthCard>
    );
}
