import { parseCookie } from 'cookie';
import { logger } from '../config/logger.js';
import { toAppError } from '../middleware/errorHandler.js';
import { Session } from '../modules/auth/session.model.js';
import { readAccessToken } from '../modules/auth/token.js';
import { sendMessageSchema } from '../modules/messages/message.schema.js';
import { saveMessage } from '../modules/messages/message.service.js';
import { broadcastStats } from '../modules/stats/stats.service.js';
import { User } from '../modules/users/user.model.js';
import { AppError } from '../utils/AppError.js';
import { parseInput } from '../utils/parseInput.js';
import { io, sessionRoom, userRoom } from './io.js';
import { isSendingTooFast } from './messageLimit.js';
import { addConnection, getOnlineUsers, removeConnection } from './presence.js';

async function sendMessage(userId: string, input: unknown) {
    const messageInput = parseInput(sendMessageSchema, input);
    if (isSendingTooFast(userId)) throw new AppError(429, 'You are sending messages too fast');

    // The sender comes from the login cookie, never from what the browser sends.
    const sender = await User.findById(userId);
    if (!sender) throw new AppError(401, 'Please log in');

    const { message, isNew } = await saveMessage(sender, messageInput);

    // Saved first, then sent, so nobody sees a message that could be lost.
    if (isNew) {
        io.emit('message:new', message);
        void broadcastStats();
    }

    return message;
}

export function startChat(): void {
    // Runs once for every new connection, before it is accepted.
    io.use(async (socket, next) => {
        try {
            const { accessToken } = parseCookie(socket.handshake.headers.cookie ?? '');
            const payload = readAccessToken(accessToken);
            // A socket can stay open for hours, so also check that the session has not ended.
            const [user, session] = payload
                ? await Promise.all([
                      User.findById(payload.userId),
                      Session.exists({ _id: payload.sessionId }),
                  ])
                : [];
            if (!payload || !user || !session) throw new AppError(401, 'Please log in');

            socket.data = {
                user: { id: user.id as string, name: user.name },
                sessionId: payload.sessionId,
            };
            next();
        } catch (error) {
            const { statusCode, message } = toAppError(error);
            if (statusCode === 500) logger.error({ err: error }, 'Socket login failed');
            next(new Error(message));
        }
    });

    io.on('connection', (socket) => {
        const { user, sessionId } = socket.data;
        void socket.join([userRoom(user.id), sessionRoom(sessionId)]);

        if (addConnection(user)) socket.broadcast.emit('user:joined', user);
        socket.emit('users:online', getOnlineUsers());

        socket.on('message:send', async (input, reply) => {
            // The browser decides whether to pass a reply function, so do not trust it.
            const respond = typeof reply === 'function' ? reply : () => {};

            try {
                const data = await sendMessage(user.id, input);
                respond({ success: true, message: 'Message sent', data });
            } catch (error) {
                const { statusCode, message, errors } = toAppError(error);
                if (statusCode === 500) logger.error({ err: error }, 'Could not send message');
                respond({ success: false, message, errors });
            }
        });

        socket.on('disconnect', () => {
            removeConnection(user.id, () => io.emit('user:left', user));
        });
    });
}
