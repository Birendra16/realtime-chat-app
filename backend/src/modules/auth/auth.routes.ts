import { Router } from 'express';
import { authLimiter } from '../../middleware/rateLimit.js';
import { login, logout, me, refresh, register, updatePassword } from './auth.controller.js';
import { authenticate } from '../../middleware/authenticate.js';

export const authRouter = Router();

authRouter.post('/register', authLimiter, register);
authRouter.post('/login', authLimiter, login);
authRouter.post('/refresh', refresh);
authRouter.post('/logout', logout);
authRouter.get('/me', authenticate, me);
authRouter.patch('/password', authLimiter, authenticate, updatePassword);
