import { randomUUID } from 'node:crypto';
import path from 'node:path';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import { isDatabaseConnected } from './config/database.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { serveFrontend } from './middleware/serveFrontend.js';
import { AppError } from './utils/AppError.js';
import { sendSuccess } from './utils/sendSuccess.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { messageRouter } from './modules/messages/message.routes.js';
import { statsRouter } from './modules/stats/stats.routes.js';
import { userRouter } from './modules/users/user.routes.js';
import cookieParser from 'cookie-parser';

export const app = express();

// Behind a host's proxies, this finds the visitor's real IP address for the login limit.
app.set('trust proxy', env.TRUST_PROXY_HOPS);

app.use(
    pinoHttp({
        logger,
        genReqId: () => randomUUID(),
        serializers: {
            req: (req: { id: string; method: string; url: string }) => ({
                id: req.id,
                method: req.method,
                url: req.url,
            }),
            res: (res: { statusCode: number }) => ({ statusCode: res.statusCode }),
        },
    }),
);
app.use(helmet());
app.use(cors({ origin: env.FRONTEND_URL, credentials: true }));
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

app.get('/health', (_req, res) => {
    if (!isDatabaseConnected()) throw new AppError(503, 'Database is not connected');
    sendSuccess(res, 200, 'Backend and database are running');
});

app.use('/api/v1/auth', authRouter);
app.use('/api/v1/users', userRouter);
app.use('/api/v1/messages', messageRouter);
app.use('/api/v1/stats', statsRouter);

if (env.NODE_ENV === 'production') {
    app.use(serveFrontend(path.resolve(import.meta.dirname, '../../frontend/dist')));
}

app.use(notFound);
app.use(errorHandler);