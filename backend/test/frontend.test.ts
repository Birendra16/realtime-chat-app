import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import express from 'express';
import request from 'supertest';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { serveFrontend } from '../src/middleware/serveFrontend.js';

const app = express();
let folder: string;

beforeAll(async () => {
    folder = await mkdtemp(path.join(tmpdir(), 'chat-frontend-'));
    await mkdir(path.join(folder, 'assets'));
    await writeFile(path.join(folder, 'index.html'), 'the page');
    await writeFile(path.join(folder, 'assets', 'app-123.js'), 'the code');
    app.use(serveFrontend(folder));
});

afterAll(() => rm(folder, { recursive: true }));

it.each(['/', '/login', '/users'])('sends the page for %s', async (address) => {
    expect((await request(app).get(address)).text).toBe('the page');
});

it('lets the browser keep built files for a year, but not the page', async () => {
    const file = await request(app).get('/assets/app-123.js');
    const page = await request(app).get('/login');

    expect(file.headers['cache-control']).toBe('public, max-age=31536000, immutable');
    expect(page.headers['cache-control']).toBe('public, max-age=0');
});

it.each(['/api/v1/wrong', '/assets/old.js'])('does not send the page for %s', async (address) => {
    expect((await request(app).get(address)).status).toBe(404);
});
