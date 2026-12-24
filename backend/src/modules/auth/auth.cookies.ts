import type { CookieOptions, Request, Response } from 'express';
import { env } from '../../config/env.js';
import type { Tokens } from './session.service.js';
import { ACCESS_TOKEN_SECONDS, REFRESH_TOKEN_SECONDS } from './token.js';

const baseOptions: CookieOptions = {
    httpOnly: true, // JavaScript cannot read it, which limits XSS
    sameSite: 'strict', // other websites cannot send it, which stops CSRF
    secure: env.NODE_ENV === 'production', // HTTPS only
};
const accessOptions: CookieOptions = { ...baseOptions, path: '/' };
// Sent only to the auth routes, so it is exposed as little as possible.
const refreshOptions: CookieOptions = { ...baseOptions, path: '/api/v1/auth' };

export function setAuthCookies(res: Response, { accessToken, refreshToken }: Tokens): void {
    res.cookie('accessToken', accessToken, {
        ...accessOptions,
        maxAge: ACCESS_TOKEN_SECONDS * 1000,
    });

    if (refreshToken) {
        res.cookie('refreshToken', refreshToken, {
            ...refreshOptions,
            maxAge: REFRESH_TOKEN_SECONDS * 1000,
        });
    }
}

export function clearAuthCookies(res: Response): void {
    res.clearCookie('accessToken', accessOptions);
    res.clearCookie('refreshToken', refreshOptions);
}

export function readAuthCookies(req: Request) {
    return req.cookies as { accessToken?: unknown; refreshToken?: unknown };
}