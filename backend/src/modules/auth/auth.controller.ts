import type { Request, Response } from 'express';
import { parseInput } from '../../utils/parseInput.js';
import { sendSuccess } from '../../utils/sendSuccess.js';
import { broadcastStats } from '../stats/stats.service.js';
import { toPublicUser } from '../users/user.model.js';
import { changePasswordSchema, loginSchema, registerSchema } from './auth.schema.js';
import { changePassword, checkLogin } from './auth.service.js';
import { createUser } from '../users/user.service.js';
import { clearAuthCookies, readAuthCookies, setAuthCookies } from './auth.cookies.js';
import { createSession, endSession, refreshSession } from './session.service.js';
import { getCurrentUser } from '../../middleware/authenticate.js';

export async function register(req: Request, res: Response) {
    const input = parseInput(registerSchema, req.body);
    const user = await createUser({ ...input, role: 'user' });
    void broadcastStats();

    setAuthCookies(res, await createSession(user.id as string));
    sendSuccess(res, 201, 'Account created successfully', toPublicUser(user));
}

export async function login(req: Request, res: Response) {
    const input = parseInput(loginSchema, req.body);
    const user = await checkLogin(input);

    setAuthCookies(res, await createSession(user.id as string));
    sendSuccess(res, 200, 'Logged in successfully', toPublicUser(user));
}

export async function refresh(req: Request, res: Response) {
    const tokens = await refreshSession(readAuthCookies(req).refreshToken);

    setAuthCookies(res, tokens);
    sendSuccess(res, 200, 'Session renewed');
}

export async function logout(req: Request, res: Response) {
    await endSession(readAuthCookies(req).refreshToken);

    clearAuthCookies(res);
    sendSuccess(res, 200, 'Logged out successfully');
}

export function me(req: Request, res: Response) {
    sendSuccess(res, 200, 'Current user', toPublicUser(getCurrentUser(req)));
}

export async function updatePassword(req: Request, res: Response) {
    const input = parseInput(changePasswordSchema, req.body);
    const userId = getCurrentUser(req).id as string;
    await changePassword(userId, input);

    // Keep this device logged in with a new session.
    setAuthCookies(res, await createSession(userId));
    sendSuccess(res, 200, 'Password changed successfully');
}
