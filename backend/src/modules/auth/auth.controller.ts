import type { Request, Response } from 'express';
import { parseInput } from '../../utils/parseInput.js';
import { sendSuccess } from '../../utils/sendSuccess.js';
import { toPublicUser } from '../users/user.model.js';
import { loginSchema, registerSchema } from './auth.schema.js';
import { checkLogin, registerUser } from './auth.service.js';

export async function register(req: Request, res: Response) {
    const input = parseInput(registerSchema, req.body);
    const user = await registerUser(input);

    sendSuccess(res, 201, 'Account created successfully', toPublicUser(user));
}

export async function login(req: Request, res: Response) {
    const input = parseInput(loginSchema, req.body);
    const user = await checkLogin(input);

    sendSuccess(res, 200, 'Logged in successfully', toPublicUser(user));
}