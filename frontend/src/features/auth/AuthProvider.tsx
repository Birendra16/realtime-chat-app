import { type ReactNode, useEffect, useState } from 'react';
import { Button } from '../../components/Button';
import { ACCOUNT_CHANGED, ApiError, SESSION_EXPIRED, api } from '../../lib/api';
import type { User } from '../../lib/types';
import { type Auth, AuthContext } from './auth-context';

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

    // JavaScript cannot read the login cookies, so ask the backend who is logged in.
    useEffect(() => {
        if (status !== 'loading') return;

        api<User>('GET', '/auth/me')
            .then(({ data }) => {
                setUser(data);
                setStatus('ready');
            })
            .catch((error: unknown) => {
                const isGuest = error instanceof ApiError && error.status === 401;
                setStatus(isGuest ? 'ready' : 'error');
            });
    }, [status]);

    useEffect(() => {
        const handleExpired = () => setUser(null);
        const handleChanged = () => {
            api<User>('GET', '/auth/me')
                .then(({ data }) => setUser((current) => current && data))
                .catch(() => {});
        };

        window.addEventListener(SESSION_EXPIRED, handleExpired);
        window.addEventListener(ACCOUNT_CHANGED, handleChanged);
        return () => {
            window.removeEventListener(SESSION_EXPIRED, handleExpired);
            window.removeEventListener(ACCOUNT_CHANGED, handleChanged);
        };
    }, []);

    const auth: Auth = {
        user,
        login: async (input) => setUser((await api<User>('POST', '/auth/login', input)).data),
        register: async (input) => setUser((await api<User>('POST', '/auth/register', input)).data),
        logout: async () => {
            await api('POST', '/auth/logout');
            setUser(null);
        },
        setUser,
    };

    if (status === 'loading') {
        return <p className="p-8 text-center text-muted">Loading…</p>;
    }

    if (status === 'error') {
        return (
            <div className="space-y-4 p-8 text-center">
                <p>Cannot reach the server.</p>
                <Button onClick={() => setStatus('loading')}>Try again</Button>
            </div>
        );
    }

    return <AuthContext value={auth}>{children}</AuthContext>;
}
