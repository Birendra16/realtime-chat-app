import type { FieldError } from './types';

export const SERVER_URL: string =
    import.meta.env.VITE_API_URL ??
    (import.meta.env.DEV ? 'http://localhost:3000' : window.location.origin);

export const SESSION_EXPIRED = 'session-expired';
export const ACCOUNT_CHANGED = 'account-changed';

export class ApiError extends Error {
    status: number;
    errors: FieldError[];

    constructor(status: number, message: string, errors: FieldError[] = []) {
        super(message);
        this.status = status;
        this.errors = errors;
    }
}

export function getErrorMessage(error: unknown): string {
    return error instanceof ApiError ? error.message : 'Something went wrong. Please try again.';
}

type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE';

async function send(method: Method, path: string, body?: unknown): Promise<Response> {
    try {
        return await fetch(`${SERVER_URL}/api/v1${path}`, {
            method,
            credentials: 'include', // the browser sends and saves the login cookies
            headers: body ? { 'Content-Type': 'application/json' } : undefined,
            body: body ? JSON.stringify(body) : undefined,
        });
    } catch {
        throw new ApiError(0, 'Cannot reach the server. Check your connection.');
    }
}

let refreshing: Promise<boolean> | null = null;

export function refreshSession(): Promise<boolean> {
    refreshing ??= send('POST', '/auth/refresh')
        .then((response) => {
            if (response.ok) return true;
            if (response.status === 401) return false;
            throw new ApiError(response.status, 'The server has a problem. Please try again.');
        })
        .finally(() => {
            refreshing = null;
        });

    return refreshing;
}

export function announceSessionExpired(): void {
    window.dispatchEvent(new Event(SESSION_EXPIRED));
}

export function announceAccountChanged(): void {
    window.dispatchEvent(new Event(ACCOUNT_CHANGED));
}

interface ApiResult<T, M> {
    success: boolean;
    message: string;
    data: T;
    meta: M;
    errors?: FieldError[];
}

export async function api<T = undefined, M = undefined>(
    method: Method,
    path: string,
    body?: unknown,
): Promise<{ data: T; meta: M }> {
    let response = await send(method, path, body);

    if (response.status === 401 && path !== '/auth/login') {
        if (await refreshSession()) response = await send(method, path, body);
        else announceSessionExpired();
    }

    if (response.status === 403) announceAccountChanged();

    const result = (await response.json().catch(() => null)) as ApiResult<T, M> | null;
    if (!result?.success) {
        throw new ApiError(
            response.status,
            result?.message ?? 'Something went wrong. Please try again.',
            result?.errors,
        );
    }

    return result;
}
