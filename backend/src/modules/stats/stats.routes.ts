import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { sendSuccess } from '../../utils/sendSuccess.js';
import { getStats } from './stats.service.js';

export const statsRouter = Router();

statsRouter.get('/', authenticate, async (_req, res) => {
    sendSuccess(res, 200, 'Totals', await getStats());
});
