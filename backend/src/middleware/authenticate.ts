import type { Request, RequestHandler } from 'express';
import { readAuthCookies } from '../modules/auth/auth.cookies.js';
import { readAccessToken } from '../modules/auth/token.js';
import { User, type UserDocument } from '../modules/users/user.model.js';
import { AppError } from '../utils/AppError.js';

declare global {
    namespace Express {
        interface Request {
            user?: UserDocument;
        }
    }
}

export const authenticate: RequestHandler = async (req, _res, next) => {
    const payload = readAccessToken(readAuthCookies(req).accessToken);
    // Checking the database blocks deleted users immediately.
    const user = payload && (await User.findById(payload.userId));
    if (!user) throw new AppError(401, 'Please log in');

    req.user = user;
    next();
};

export function getCurrentUser(req: Request): UserDocument {
    if (!req.user) throw new AppError(401, 'Please log in');
    return req.user;
}