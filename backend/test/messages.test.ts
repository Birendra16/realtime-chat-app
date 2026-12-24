import request from 'supertest';
import { expect, it } from 'vitest';
import { app } from '../src/app.js';
import { Message } from '../src/modules/messages/message.model.js';
import { createLoggedInUser } from './helpers.js';

const get = (path: string, cookie = '') => request(app).get(`/api/v1${path}`).set('Cookie', cookie);

async function saveMessages({ id, name }: { id: string; name: string }, texts: string[]) {
    await Message.insertMany(
        texts.map((text) => ({ senderId: id, senderName: name, text, clientId: text })),
    );
}

it('history and totals need a login', async () => {
    expect((await get('/messages')).status).toBe(401);
    expect((await get('/stats')).status).toBe(401);
});

it('reads history in pages, newest page first', async () => {
    const asha = await createLoggedInUser('Asha');
    await saveMessages(asha, ['one', 'two', 'three', 'four', 'five']);

    const pages: string[][] = [];
    let cursor: string | null = '';
    while (cursor !== null) {
        const before: string = cursor && `&before=${cursor}`;
        const { body } = await get(`/messages?limit=2${before}`, asha.cookie);
        pages.push(body.data.map((message: { text: string }) => message.text));
        cursor = body.meta.nextCursor;
    }

    expect(pages).toEqual([['four', 'five'], ['two', 'three'], ['one']]);
});

it('counts all messages and users', async () => {
    const asha = await createLoggedInUser('Asha');
    await saveMessages(asha, ['one', 'two']);

    const { body } = await get('/stats', asha.cookie);
    expect(body.data).toEqual({ totalMessages: 2, totalUsers: 1 });
});
