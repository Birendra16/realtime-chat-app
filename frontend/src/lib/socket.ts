import { type Socket, io } from 'socket.io-client';
import { SERVER_URL } from './api';
import type { Message, OnlineUser, Stats } from './types';

type SendResult =
    | { success: true; message: string; data: Message }
    | { success: false; message: string };

interface ServerEvents {
    'message:new': (message: Message) => void;
    'user:joined': (user: OnlineUser) => void;
    'user:left': (user: OnlineUser) => void;
    'users:online': (users: OnlineUser[]) => void;
    'stats:update': (stats: Stats) => void;
    'account:updated': () => void;
}

interface ClientEvents {
    'message:send': (
        input: { text: string; clientId: string },
        reply: (result: SendResult) => void,
    ) => void;
}

export const socket: Socket<ServerEvents, ClientEvents> = io(SERVER_URL, {
    autoConnect: false,
    withCredentials: true,
});
