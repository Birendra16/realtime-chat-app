import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { parseInput } from '../../utils/parseInput.js';
import { sendSuccess } from '../../utils/sendSuccess.js';
import { listMessagesSchema } from './message.schema.js';
import { listMessages } from './message.service.js';

export const messageRouter = Router();

messageRouter.get('/', authenticate, async (req, res) => {
    const input = parseInput(listMessagesSchema, req.query);
    const { messages, meta } = await listMessages(input);

    sendSuccess(res, 200, 'Messages', messages, meta);
});
