import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { requireAdmin, requireSelfOrAdmin } from '../../middleware/authorize.js';
import { create, getOne, list, remove, update } from './user.controller.js';

export const userRouter = Router();

userRouter.use(authenticate);

userRouter.get('/', requireAdmin, list);
userRouter.post('/', requireAdmin, create);
userRouter.get('/:id', requireSelfOrAdmin, getOne);
userRouter.patch('/:id', requireSelfOrAdmin, update);
userRouter.delete('/:id', requireSelfOrAdmin, remove);
