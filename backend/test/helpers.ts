import { randomUUID } from 'node:crypto';
import { createSession } from '../src/modules/auth/session.service.js';
import { createUser } from '../src/modules/users/user.service.js';

export async function createLoggedInUser(name: string, role: 'user' | 'admin' = 'user') {
    const user = await createUser({
        name,
        email: `${randomUUID()}@example.com`,
        password: 'password123',
        role,
    });
    const id = user.id as string;
    const { accessToken, refreshToken } = await createSession(id);

    return { id, name, cookie: `accessToken=${accessToken}; refreshToken=${refreshToken}` };
}
