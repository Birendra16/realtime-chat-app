import { useEffect, useState } from 'react';
import { Button } from '../../components/Button';
import { api, getErrorMessage } from '../../lib/api';
import type { User } from '../../lib/types';
import { useAuth } from '../auth/auth-context';
import { UserDialog } from './UserDialog';

interface PageMeta {
    page: number;
    total: number;
    totalPages: number;
}

export function UsersPage() {
    const { user: currentUser, setUser } = useAuth();
    const [page, setPage] = useState(1);
    const [reloadCount, setReloadCount] = useState(0);
    const [list, setList] = useState<{ data: User[]; meta: PageMeta } | null>(null);
    const [dialog, setDialog] = useState<{ user?: User } | null>(null);
    const [error, setError] = useState('');

    useEffect(() => {
        let isCurrent = true;

        api<User[], PageMeta>('GET', `/users?page=${page}`)
            .then((result) => {
                if (!isCurrent) return;
                setList(result);
                setError('');
                if (page > 1 && page > result.meta.totalPages) setPage(result.meta.totalPages);
            })
            .catch((reason: unknown) => {
                if (isCurrent) setError(getErrorMessage(reason));
            });

        return () => {
            isCurrent = false;
        };
    }, [page, reloadCount]);

    const reload = () => setReloadCount((count) => count + 1);

    async function deleteUser(user: User) {
        if (!window.confirm(`Delete ${user.name}? This cannot be undone.`)) return;

        try {
            await api('DELETE', `/users/${user.id}`);
            reload();
        } catch (reason) {
            setError(getErrorMessage(reason));
        }
    }

    return (
        <div className="h-full overflow-y-auto">
            <div className="mx-auto max-w-4xl space-y-4 p-4">
                <div className="flex items-center justify-between">
                    <h1 className="text-xl font-bold">Users {list && `(${list.meta.total})`}</h1>
                    <Button onClick={() => setDialog({})}>Add user</Button>
                </div>
                {error && (
                    <p role="alert" className="text-sm text-danger">
                        {error}
                    </p>
                )}
                {!list && !error && <p className="text-muted">Loading…</p>}
                {list && (
                    <ul className="divide-y divide-line rounded-xl border border-line bg-panel">
                        {list.data.map((user) => (
                            <li key={user.id} className="flex flex-wrap items-center gap-3 p-3">
                                <div className="min-w-0 flex-1 basis-48">
                                    <p className="truncate font-semibold">
                                        {user.name}
                                        {user.role === 'admin' && (
                                            <span className="ml-2 text-xs font-semibold text-accent">
                                                Admin
                                            </span>
                                        )}
                                    </p>
                                    <p className="truncate text-sm text-muted">{user.email}</p>
                                </div>
                                <Button look="plain" onClick={() => setDialog({ user })}>
                                    Edit
                                </Button>
                                <Button
                                    look="danger"
                                    disabled={user.id === currentUser?.id}
                                    onClick={() => void deleteUser(user)}
                                >
                                    Delete
                                </Button>
                            </li>
                        ))}
                    </ul>
                )}
                {list && list.meta.totalPages > 1 && (
                    <div className="flex items-center justify-center gap-3 text-sm">
                        <Button look="plain" disabled={page === 1} onClick={() => setPage(page - 1)}>
                            Previous
                        </Button>
                        Page {page} of {list.meta.totalPages}
                        <Button
                            look="plain"
                            disabled={page >= list.meta.totalPages}
                            onClick={() => setPage(page + 1)}
                        >
                            Next
                        </Button>
                    </div>
                )}
            </div>
            {dialog && (
                <UserDialog
                    user={dialog.user}
                    isSelf={dialog.user !== undefined && dialog.user.id === currentUser?.id}
                    onClose={() => setDialog(null)}
                    onSaved={(saved) => {
                        if (saved.id === currentUser?.id) setUser(saved);
                        setDialog(null);
                        reload();
                    }}
                />
            )}
        </div>
    );
}
