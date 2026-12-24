import { Router } from 'express';
import { authLimiter } from '../../middleware/rateLimit.js';
import { login, register } from './auth.controller.js';

export const authRouter = Router();

authRouter.post('/register', authLimiter, register);
authRouter.post('/login', authLimiter, login);