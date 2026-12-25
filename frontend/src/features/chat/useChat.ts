import { useEffect, useReducer, useState } from 'react';
import { announceSessionExpired, api, getErrorMessage, refreshSession } from '../../lib/api';
import { socket } from '../../lib/socket';
import type { Message, OnlineUser, Stats, User } from '../../lib/types';
import { type ChatMessage, chatReducer, emptyChat } from './chatReducer';

const REPLY_TIMEOUT_MS = 10_000;
const RETRY_DELAY_MS = 2_000;

interface HistoryMeta {
    nextCursor: string | null;
}

export function useChat(user: User) {
    const [chat, dispatch] = useReducer(chatReducer, emptyChat);
    const [online, setOnline] = useState<OnlineUser[]>([]);
    const [stats, setStats] = useState<Stats | null>(null);
    const [isConnected, setIsConnected] = useState(false);
    const [isLoadingOlder, setIsLoadingOlder] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        let retryTimer: number | undefined;

        async function loadLatest() {
            try {
                const [history, totals] = await Promise.all([
                    api<Message[], HistoryMeta>('GET', '/messages'),
                    api<Stats>('GET', '/stats'),
                ]);
                dispatch({
                    type: 'latest',
                    messages: history.data,
                    nextCursor: history.meta.nextCursor,
                });
                setStats(totals.data);
                setError('');
            } catch (reason) {
                setError(getErrorMessage(reason));
            }
        }

        async function handleClosed() {
            setIsConnected(false);
            if (socket.active) return;

            try {
                if (!(await refreshSession())) return announceSessionExpired();
            } catch {
                // Network problem: try again below.
            }
            retryTimer = window.setTimeout(() => socket.connect(), RETRY_DELAY_MS);
        }

        socket.on('connect', () => {
            setIsConnected(true);
            void loadLatest();
        });
        socket.on('connect_error', () => void handleClosed());
        socket.on('disconnect', () => void handleClosed());

        socket.on('message:new', (message) => {
            dispatch({ type: 'message', message: { ...message, status: 'sent' } });
        });
        socket.on('stats:update', setStats);
        socket.on('users:online', setOnline);
        socket.on('user:joined', (joined) => {
            setOnline((users) => [...users.filter(({ id }) => id !== joined.id), joined]);
            dispatch({ type: 'notice', text: `${joined.name} joined` });
        });
        socket.on('user:left', (left) => {
            setOnline((users) => users.filter(({ id }) => id !== left.id));
            dispatch({ type: 'notice', text: `${left.name} left` });
        });

        socket.connect();

        return () => {
            window.clearTimeout(retryTimer);
            socket.off();
            socket.disconnect();
        };
    }, []);

    async function deliver(message: ChatMessage) {
        dispatch({ type: 'message', message: { ...message, status: 'sending', error: undefined } });
        const { text, clientId } = message;

        try {
            const result = await socket
                .timeout(REPLY_TIMEOUT_MS)
                .emitWithAck('message:send', { text, clientId });

            dispatch({
                type: 'message',
                message: result.success
                    ? { ...result.data, status: 'sent' }
                    : { ...message, status: 'failed', error: result.message },
            });
        } catch {
            dispatch({
                type: 'message',
                message: { ...message, status: 'failed', error: 'Not sent. Check your connection.' },
            });
        }
    }

    function sendMessage(text: string) {
        const clientId = crypto.randomUUID();

        void deliver({
            id: clientId,
            clientId,
            text,
            sender: { id: user.id, name: user.name },
            createdAt: new Date().toISOString(),
            status: 'sending',
        });
    }

    async function loadOlder() {
        setIsLoadingOlder(true);
        try {
            const { data, meta } = await api<Message[], HistoryMeta>(
                'GET',
                `/messages?before=${chat.nextCursor}`,
            );
            dispatch({ type: 'older', messages: data, nextCursor: meta.nextCursor });
            setError('');
        } catch (reason) {
            setError(getErrorMessage(reason));
        } finally {
            setIsLoadingOlder(false);
        }
    }

    return {
        items: chat.items,
        hasOlder: chat.nextCursor !== null,
        online,
        stats,
        isConnected,
        isLoadingOlder,
        error,
        sendMessage,
        retryMessage: (message: ChatMessage) => void deliver(message),
        loadOlder: () => void loadOlder(),
    };
}
