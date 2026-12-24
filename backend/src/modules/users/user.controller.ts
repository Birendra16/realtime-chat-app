import type { Request, Response } from 'express';
import { getCurrentUser } from '../../middleware/authenticate.js';
import { parseInput } from '../../utils/parseInput.js';
import { sendSuccess } from '../../utils/sendSuccess.js';
import { clearAuthCookies } from '../auth/auth.cookies.js';
import { broadcastStats } from '../stats/stats.service.js';
import { toPublicUser } from './user.model.js';
import {
    createUserSchema,
    listUsersSchema,
    updateUserSchema,
    userIdSchema,
} from './user.schema.js';
import * as userService from './user.service.js';

export async function list(req: Request, res: Response) {
    const input = parseInput(listUsersSchema, req.query);
    const { users, meta } = await userService.listUsers(input);

    sendSuccess(res, 200, 'Users', users.map(toPublicUser), meta);
}

export async function create(req: Request, res: Response) {
    const input = parseInput(createUserSchema, req.body);
    const user = await userService.createUser(input);
    void broadcastStats();

    sendSuccess(res, 201, 'User created successfully', toPublicUser(user));
}

export async function getOne(req: Request, res: Response) {
    const { id } = parseInput(userIdSchema, req.params);
    const user = await userService.getUser(id);

    sendSuccess(res, 200, 'User', toPublicUser(user));
}

export async function update(req: Request, res: Response) {
    const { id } = parseInput(userIdSchema, req.params);
    const input = parseInput(updateUserSchema, req.body);
    const user = await userService.updateUser(getCurrentUser(req), id, input);

    sendSuccess(res, 200, 'User updated successfully', toPublicUser(user));
}

export async function remove(req: Request, res: Response) {
    const { id } = parseInput(userIdSchema, req.params);
    const currentUser = getCurrentUser(req);
    await userService.deleteUser(currentUser, id);
    void broadcastStats();

    if (currentUser.id === id) clearAuthCookies(res);
    sendSuccess(res, 200, 'User deleted successfully');
}
