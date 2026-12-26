import type { Request, RequestHandler } from 'express';
import { readAuthCookies } from '../modules/auth/auth.cookies.js';
import { findLoggedInUser } from '../modules/auth/session.service.js';
import type { UserDocument } from '../modules/users/user.model.js';
import { AppError } from '../utils/AppError.js';

declare global {
    namespace Express {
        interface Request {
            user?: UserDocument;
        }
    }
}

export const authenticate: RequestHandler = async (req, _res, next) => {
    const { user } = await findLoggedInUser(readAuthCookies(req).accessToken);
    req.user = user;
    next();
};

export function getCurrentUser(req: Request): UserDocument {
    if (!req.user) throw new AppError(401, 'Please log in');
    return req.user;
}