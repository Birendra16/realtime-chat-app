import type { RequestHandler } from 'express';
import { AppError } from '../utils/AppError.js';
import { getCurrentUser } from './authenticate.js';

const FORBIDDEN = 'You do not have permission to do this';

export const requireAdmin: RequestHandler = (req, _res, next) => {
    if (getCurrentUser(req).role !== 'admin') throw new AppError(403, FORBIDDEN);
    next();
};

export const requireSelfOrAdmin: RequestHandler = (req, _res, next) => {
    const user = getCurrentUser(req);
    if (user.role !== 'admin' && user.id !== req.params.id) throw new AppError(403, FORBIDDEN);
    next();
};
