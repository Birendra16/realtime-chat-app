import { rateLimit } from 'express-rate-limit';
import { AppError } from '../utils/AppError.js';

export const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, _res, next) => {
        next(new AppError(429, 'Too many attempts. Please try again later.'));
    },
});