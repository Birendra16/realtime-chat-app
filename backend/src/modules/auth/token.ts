import { createHash, randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../../config/env.js';

export const ACCESS_TOKEN_SECONDS = 15 * 60;
export const REFRESH_TOKEN_SECONDS = 7 * 24 * 60 * 60;

const accessPayload = z.object({ userId: z.string(), sessionId: z.string() });
const refreshPayload = z.object({ sessionId: z.string() });

export function signAccessToken(userId: string, sessionId: string): string {
    return jwt.sign({ userId, sessionId }, env.JWT_ACCESS_SECRET, { expiresIn: ACCESS_TOKEN_SECONDS });
}

export function signRefreshToken(sessionId: string): string {
    return jwt.sign({ sessionId }, env.JWT_REFRESH_SECRET, {
        expiresIn: REFRESH_TOKEN_SECONDS,
        jwtid: randomUUID(),
    });
}

function readToken<T extends z.ZodType>(token: unknown, secret: string, payload: T) {
    if (typeof token !== 'string') return null;

    try {
        return payload.parse(jwt.verify(token, secret, { algorithms: ['HS256'] }));
    } catch {
        return null;
    }
}

export const readAccessToken = (token: unknown) =>
    readToken(token, env.JWT_ACCESS_SECRET, accessPayload);

export const readRefreshToken = (token: unknown) =>
    readToken(token, env.JWT_REFRESH_SECRET, refreshPayload);

export function hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
}