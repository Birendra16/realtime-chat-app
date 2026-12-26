import { Server } from 'socket.io';
import { env } from '../config/env.js';
import type { PublicMessage } from '../modules/messages/message.model.js';
import type { Stats } from '../modules/stats/stats.service.js';
import type { FieldError } from '../utils/AppError.js';

export interface OnlineUser {
    id: string;
    name: string;
}

export type SendResult =
    | { success: true; message: string; data: PublicMessage }
    | { success: false; message: string; errors?: FieldError[] };

interface ServerToClientEvents {
    'message:new': (message: PublicMessage) => void;
    'user:joined': (user: OnlineUser) => void;
    'user:left': (user: OnlineUser) => void;
    'users:online': (users: OnlineUser[]) => void;
    'stats:update': (stats: Stats) => void;
    'account:updated': () => void;
}

interface ClientToServerEvents {
    // The input is unknown because the browser can send anything.
    'message:send': (input: unknown, reply?: (result: SendResult) => void) => void;
}

interface SocketData {
    user: OnlineUser;
    sessionId: string;
}

// Created here and attached to the server in server.ts, so any module can send events.
export const io = new Server<
    ClientToServerEvents,
    ServerToClientEvents,
    Record<string, never>,
    SocketData
>({
    cors: { origin: env.FRONTEND_URL, credentials: true },
    maxHttpBufferSize: 100_000,
});

export const userRoom = (userId: string) => `user:${userId}`;
export const sessionRoom = (sessionId: string) => `session:${sessionId}`;
