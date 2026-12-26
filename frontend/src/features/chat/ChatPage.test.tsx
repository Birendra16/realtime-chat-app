import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { AuthContext } from '../auth/auth-context';
import { ChatPage } from './ChatPage';

vi.mock('../../lib/socket', () => {
    const handlers = new Map<string, () => void>();
    return {
        socket: {
            on: (event: string, handler: () => void) => handlers.set(event, handler),
            off: () => handlers.clear(),
            connect: () => handlers.get('connect')?.(),
            disconnect: () => {},
        },
    };
});

const message = {
    id: '1',
    clientId: 'client-1',
    text: 'Namaste',
    sender: { id: 'ravi', name: 'Ravi' },
    createdAt: '2026-01-01T10:00:00.000Z',
};

const reply = (status: number, body: object) => async () =>
    new Response(JSON.stringify(body), { status });

function openChat(loadMessages: () => Promise<Response>) {
    const server = { loadMessages };
    vi.stubGlobal('fetch', (url: string) =>
        url.endsWith('/messages')
            ? server.loadMessages()
            : reply(200, { success: true, data: { totalMessages: 1, totalUsers: 2 } })(),
    );

    const user = { id: 'asha', name: 'Asha', email: '', role: 'user' as const, createdAt: '' };
    const auth = { user, register: vi.fn(), login: vi.fn(), logout: vi.fn(), setUser: vi.fn() };
    render(
        <AuthContext value={auth}>
            <ChatPage />
        </AuthContext>,
    );
    return server;
}

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

it('says "Loading" until the messages arrive', async () => {
    openChat(() => new Promise(() => {}));

    expect(await screen.findByText('Loading messages…')).toBeTruthy();
    expect(screen.queryByText(/No messages yet/)).toBeNull();
});

it('says that the chat is empty only when it is', async () => {
    openChat(reply(200, { success: true, data: [], meta: { nextCursor: null } }));

    expect(await screen.findByText(/No messages yet/)).toBeTruthy();
});

it('can load the messages again after an error', async () => {
    const server = openChat(reply(500, { success: false, message: 'Something went wrong' }));
    expect(await screen.findByText(/Something went wrong/)).toBeTruthy();
    expect(screen.queryByText(/No messages yet/)).toBeNull();

    server.loadMessages = reply(200, {
        success: true,
        data: [message],
        meta: { nextCursor: null },
    });
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('Namaste')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
});
