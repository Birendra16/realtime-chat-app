import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { type Socket, io as createClient } from 'socket.io-client';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { app } from '../src/app.js';
import { endAllSessions } from '../src/modules/auth/session.service.js';
import { Message } from '../src/modules/messages/message.model.js';
import { getUser, updateUser } from '../src/modules/users/user.service.js';
import { startChat } from '../src/socket/chat.js';
import { io } from '../src/socket/io.js';
import { createLoggedInUser } from './helpers.js';

const server = createServer(app);
const clients: Socket[] = [];

beforeAll(async () => {
    io.attach(server);
    startChat();
    await new Promise<void>((resolve) => server.listen(0, resolve));
});

afterEach(() => {
    for (const client of clients.splice(0)) client.disconnect();
});

afterAll(() => io.close());

function openSocket(cookie = '', userId?: string): Socket {
    const { port } = server.address() as AddressInfo;
    const client = createClient(`http://localhost:${port}`, {
        extraHeaders: { cookie },
        auth: { userId },
        forceNew: true,
        reconnection: false,
    });
    clients.push(client);
    return client;
}

const nextEvent = (client: Socket, name: string) =>
    new Promise<any>((resolve) => client.once(name, resolve));

async function joinChat(name: string) {
    const user = await createLoggedInUser(name);
    const client = openSocket(user.cookie);
    await nextEvent(client, 'users:online');
    return { client, user: { id: user.id, name } };
}

const send = (client: Socket, text: string, clientId: string = randomUUID()) =>
    client.emitWithAck('message:send', { text, clientId });

it('refuses a connection without a login', async () => {
    const error = await nextEvent(openSocket(), 'connect_error');

    expect(error.message).toBe('Please log in');
});

it('refuses a tab that shows a different user than the login cookie', async () => {
    const asha = await createLoggedInUser('Asha');
    const ravi = await createLoggedInUser('Ravi');

    const error = await nextEvent(openSocket(ravi.cookie, asha.id), 'connect_error');
    expect(error.message).toBe('Account changed');

    const online = await nextEvent(openSocket(ravi.cookie, ravi.id), 'users:online');
    expect(online).toContainEqual({ id: ravi.id, name: 'Ravi' });
});

it('saves a message and sends it to everyone with the new totals', async () => {
    const asha = await joinChat('Asha');
    const ravi = await joinChat('Ravi');
    const received = nextEvent(ravi.client, 'message:new');
    const totals = nextEvent(ravi.client, 'stats:update');

    const reply = await send(asha.client, ' Hello ');

    expect(reply.success).toBe(true);
    expect(await received).toEqual(reply.data);
    expect(reply.data).toMatchObject({ text: 'Hello', sender: asha.user });
    expect(await totals).toEqual({ totalMessages: 1, totalUsers: 2 });
    expect(await Message.countDocuments({ text: 'Hello' })).toBe(1);
});

it('saves a repeated message only once', async () => {
    const { client } = await joinChat('Asha');
    let received = 0;
    client.on('message:new', () => received++);
    const clientId = randomUUID();

    const first = await send(client, 'Hello', clientId);
    const second = await send(client, 'Hello', clientId);

    expect(second).toEqual(first);
    expect(received).toBe(1);
    expect(await Message.countDocuments()).toBe(1);
});

it.each([
    ['an empty text', { text: '   ', clientId: randomUUID() }],
    ['only invisible characters', { text: '\u200b\u3164', clientId: randomUUID() }],
    ['a text that is too long', { text: 'a'.repeat(1001), clientId: randomUUID() }],
    ['a fake sender', { text: 'Hi', clientId: randomUUID(), senderId: 'someone-else' }],
    ['no data', undefined],
])('refuses a message with %s', async (_case, input) => {
    const { client } = await joinChat('Asha');

    expect((await client.emitWithAck('message:send', input)).success).toBe(false);
    expect(await Message.countDocuments()).toBe(0);
});

it('stops a user who sends too many messages', async () => {
    const { client } = await joinChat('Asha');
    const replies = await Promise.all(Array.from({ length: 11 }, () => send(client, 'spam')));

    expect(replies.filter((reply) => reply.success)).toHaveLength(10);
});

it('tells others when a user joins and leaves', async () => {
    const asha = await joinChat('Asha');
    const joined: unknown[] = [];
    const left: unknown[] = [];
    asha.client.on('user:joined', (user) => joined.push(user));
    asha.client.on('user:left', (user) => left.push(user));

    const ravi = await joinChat('Ravi');
    await vi.waitFor(() => expect(joined).toContainEqual(ravi.user));

    ravi.client.disconnect();
    // "Left" comes 3 seconds later, so a page refresh does not count as leaving.
    expect(left).not.toContainEqual(ravi.user);
    await vi.waitFor(() => expect(left).toContainEqual(ravi.user), 4_500);
});

it('shows a new name in the online list', async () => {
    const asha = await joinChat('Asha');
    const ravi = await joinChat('Ravi');
    const online = nextEvent(ravi.client, 'users:online');
    const updated = vi.fn();
    asha.client.on('account:updated', updated);

    const user = await getUser(asha.user.id);
    await updateUser(user, asha.user.id, { name: 'Asha Rai' });

    expect(await online).toContainEqual({ id: asha.user.id, name: 'Asha Rai' });
    await vi.waitFor(() => expect(updated).toHaveBeenCalledOnce());
});

it('closes the connection when the session ends', async () => {
    const { client, user } = await joinChat('Asha');
    const closed = nextEvent(client, 'disconnect');
    await endAllSessions(user.id);

    expect(await closed).toBe('io server disconnect');
});
