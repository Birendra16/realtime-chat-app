import request, { type Response } from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { Session } from '../src/modules/auth/session.model.js';

const asha = { name: 'Asha', email: 'asha@example.com', password: 'password123' };

const post = (path: string, body: object = {}, cookie = '') =>
    request(app).post(`/api/v1/auth${path}`).set('Cookie', cookie).send(body);
const getMe = (cookie = '') => request(app).get('/api/v1/auth/me').set('Cookie', cookie);

const readSetCookies = (response: Response) => response.get('Set-Cookie') ?? [];
const readCookies = (response: Response) =>
    readSetCookies(response)
        .map((cookie) => cookie.split(';')[0])
        .join('; ');

describe('register', () => {
    it('creates a normal user and logs them in', async () => {
        const response = await post('/register', asha);

        expect(response.status).toBe(201);
        expect(response.body.data).toMatchObject({ name: 'Asha', role: 'user' });
        expect(JSON.stringify(response.body)).not.toMatch(/password|token/i);
        expect((await getMe(readCookies(response))).body.data.email).toBe(asha.email);
    });

    it('sends both tokens in cookies that JavaScript cannot read', async () => {
        const cookies = readSetCookies(await post('/register', asha));

        expect(cookies).toHaveLength(2);
        for (const cookie of cookies) expect(cookie).toMatch(/HttpOnly; SameSite=Strict/);
    });

    it('says what is wrong with each field', async () => {
        const response = await post('/register', { name: '', email: 'abc' });

        expect(response.status).toBe(400);
        expect(response.body.errors).toEqual([
            { field: 'name', message: 'Name is required' },
            { field: 'email', message: 'Enter a valid email' },
            { field: 'password', message: 'Password is required' },
        ]);
    });

    it('does not let anyone register as an admin', async () => {
        expect((await post('/register', { ...asha, role: 'admin' })).status).toBe(400);
    });

    it('creates only one account when the same email is sent twice at once', async () => {
        const responses = await Promise.all([post('/register', asha), post('/register', asha)]);

        expect(responses.map(({ status }) => status).sort()).toEqual([201, 409]);
    });
});

describe('login', () => {
    it('gives the same answer for a wrong password and an unknown email', async () => {
        await post('/register', asha);
        const wrongPassword = await post('/login', { ...asha, name: undefined, password: 'wrong' });
        const unknownEmail = await post('/login', { email: 'no@example.com', password: 'wrong' });

        expect(wrongPassword.status).toBe(401);
        expect(unknownEmail.status).toBe(401);
        expect(wrongPassword.body.message).toBe(unknownEmail.body.message);
    });

    it('is needed to see the current user', async () => {
        expect((await getMe()).status).toBe(401);
        expect((await getMe('accessToken=fake')).status).toBe(401);
    });
});

describe('refresh', () => {
    it('replaces the refresh token every time', async () => {
        const oldCookies = readCookies(await post('/register', asha));
        const response = await post('/refresh', {}, oldCookies);

        expect(response.status).toBe(200);
        expect(readCookies(response)).toContain('refreshToken=');
        expect(readCookies(response)).not.toBe(oldCookies);
    });

    it('lets a second tab use the old token for a few seconds', async () => {
        const oldCookies = readCookies(await post('/register', asha));
        await post('/refresh', {}, oldCookies);
        const secondTab = await post('/refresh', {}, oldCookies);

        expect(secondTab.status).toBe(200);
        expect(readCookies(secondTab)).not.toContain('refreshToken=');
    });

    it('ends the session when an old token is used again later', async () => {
        const oldCookies = readCookies(await post('/register', asha));
        const newCookies = readCookies(await post('/refresh', {}, oldCookies));
        await Session.updateMany({}, { rotatedAt: new Date(Date.now() - 60_000) });

        expect((await post('/refresh', {}, oldCookies)).status).toBe(401);
        expect((await post('/refresh', {}, newCookies)).status).toBe(401);
    });
});

it('says when the text encoding is not supported', async () => {
    const response = await request(app)
        .post('/api/v1/auth/login')
        .set('Content-Type', 'application/json; charset=unknown')
        .send('{}');

    expect(response.status).toBe(415);
});

it('logout ends the session, so a copied token stops working', async () => {
    const cookies = readCookies(await post('/register', asha));
    expect((await getMe(cookies)).status).toBe(200);
    await post('/logout', {}, cookies);

    expect((await getMe(cookies)).status).toBe(401);
    expect((await post('/refresh', {}, cookies)).status).toBe(401);
});

// Keep this last: after it, this file cannot register or log in any more.
it('blocks too many login attempts', async () => {
    const responses = await Promise.all(Array.from({ length: 21 }, () => post('/login')));

    expect(responses.map(({ status }) => status)).toContain(429);
});
