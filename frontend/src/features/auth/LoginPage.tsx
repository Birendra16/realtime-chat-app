import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router';
import { z } from 'zod';
import { Button } from '../../components/Button';
import { Field } from '../../components/Field';
import { emailField, showServerErrors } from '../../lib/forms';
import { AuthCard } from './AuthCard';
import { type LoginInput, useAuth } from './auth-context';

const loginSchema = z.object({
    email: emailField,
    password: z.string().min(1, 'Password is required'),
});

export function LoginPage() {
    const { login } = useAuth();
    const { register, handleSubmit, setError, formState } = useForm<LoginInput>({
        resolver: zodResolver(loginSchema),
    });
    const { errors, isSubmitting } = formState;

    const submit = handleSubmit(async (input) => {
        try {
            await login(input);
        } catch (error) {
            showServerErrors(error, ['email', 'password'], setError);
        }
    });

    return (
        <AuthCard title="Welcome back" subtitle="Log in to continue to the chat">
            <form onSubmit={submit} noValidate className="space-y-4">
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
                    placeholder="Enter your password"
                    type="password"
                    autoComplete="current-password"
                    error={errors.password?.message}
                    {...register('password')}
                />
                {errors.root && (
                    <p role="alert" className="text-sm text-danger">
                        {errors.root.message}
                    </p>
                )}
                <Button type="submit" disabled={isSubmitting} className="w-full">
                    {isSubmitting ? 'Logging in…' : 'Log in'}
                </Button>
            </form>
            <p className="mt-6 text-center text-sm text-muted">
                No account yet?{' '}
                <Link to="/register" className="font-semibold text-accent underline">
                    Create one
                </Link>
            </p>
        </AuthCard>
    );
}
