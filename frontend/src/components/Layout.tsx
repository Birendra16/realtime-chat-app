import { useState } from 'react';
import { NavLink, Outlet } from 'react-router';
import { useAuth } from '../features/auth/auth-context';
import { getErrorMessage } from '../lib/api';
import { Button } from './Button';

const linkStyle = ({ isActive }: { isActive: boolean }) =>
    `rounded-md px-2 py-1 text-sm font-medium ${isActive ? 'text-accent' : 'text-muted hover:text-ink'}`;

export function Layout() {
    const { user, logout } = useAuth();
    const [error, setError] = useState('');

    return (
        <div className="flex h-dvh flex-col">
            <header className="flex items-center gap-3 border-b border-line bg-panel px-4 py-2">
                <span className="font-bold max-sm:hidden">Realtime Chat</span>
                <nav className="flex gap-1">
                    <NavLink to="/" className={linkStyle}>
                        Chat
                    </NavLink>
                    {user?.role === 'admin' && (
                        <NavLink to="/users" className={linkStyle}>
                            Users
                        </NavLink>
                    )}
                </nav>
                <span className="ml-auto truncate text-sm text-muted">{user?.name}</span>
                <Button
                    look="plain"
                    className="shrink-0"
                    onClick={() => {
                        logout().catch((reason: unknown) => setError(getErrorMessage(reason)));
                    }}
                >
                    Log out
                </Button>
            </header>
            {error && (
                <p role="alert" className="bg-panel px-4 py-2 text-sm text-danger">
                    {error}
                </p>
            )}
            <main className="min-h-0 flex-1">
                <Outlet />
            </main>
        </div>
    );
}
