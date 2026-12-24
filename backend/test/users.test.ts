import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { createLoggedInUser } from './helpers.js';

const send = (
    method: 'get' | 'post' | 'patch' | 'delete',
    path: string,
    cookie: string,
    body?: object,
) => request(app)[method](`/api/v1/users${path}`).set('Cookie', cookie).send(body);

describe('a normal user', () => {
    it('can see and edit only their own account', async () => {
        const asha = await createLoggedInUser('Asha');
        const ravi = await createLoggedInUser('Ravi');

        expect((await send('get', `/${asha.id}`, asha.cookie)).status).toBe(200);
        expect((await send('patch', `/${asha.id}`, asha.cookie, { name: 'Asha K' })).status).toBe(200);
        expect((await send('get', `/${ravi.id}`, asha.cookie)).status).toBe(403);
        expect((await send('patch', `/${ravi.id}`, asha.cookie, { name: 'Bad' })).status).toBe(403);
        expect((await send('delete', `/${ravi.id}`, asha.cookie)).status).toBe(403);
    });

    it('cannot list users, add users or become an admin', async () => {
        const { id, cookie } = await createLoggedInUser('Asha');

        expect((await send('get', '/', cookie)).status).toBe(403);
        expect((await send('post', '/', cookie, {})).status).toBe(403);
        expect((await send('patch', `/${id}`, cookie, { role: 'admin' })).status).toBe(403);
    });
});

describe('an admin', () => {
    it('can add, list, edit and delete users', async () => {
        const { cookie } = await createLoggedInUser('Boss', 'admin');
        const input = { name: 'Sita', email: 'sita@example.com', password: 'password123' };

        const created = await send('post', '/', cookie, input);
        expect(created.status).toBe(201);
        const path = `/${created.body.data.id}`;

        const list = await send('get', '/?limit=1', cookie);
        expect(list.body.data).toHaveLength(1);
        expect(list.body.meta).toEqual({ page: 1, limit: 1, total: 2, totalPages: 2 });

        const edited = await send('patch', path, cookie, { role: 'admin' });
        expect(edited.body.data).toMatchObject({ name: 'Sita', role: 'admin' });

        expect((await send('delete', path, cookie)).status).toBe(200);
        expect((await send('get', path, cookie)).status).toBe(404);
    });

    it('cannot delete their own account or change their own role', async () => {
        const { id, cookie } = await createLoggedInUser('Boss', 'admin');

        expect((await send('delete', `/${id}`, cookie)).status).toBe(403);
        expect((await send('patch', `/${id}`, cookie, { role: 'user' })).status).toBe(403);
    });
});

it('a deleted user is logged out immediately', async () => {
    const admin = await createLoggedInUser('Boss', 'admin');
    const asha = await createLoggedInUser('Asha');
    await send('delete', `/${asha.id}`, admin.cookie);

    expect((await send('get', `/${asha.id}`, asha.cookie)).status).toBe(401);
});
