import { useEffect, useReducer, useState } from 'react';
import {
    announceAccountChanged,
    announceSessionExpired,
    api,
    getErrorMessage,
    refreshSession,
} from '../../lib/api';
import { socket } from '../../lib/socket';
import type { Message, OnlineUser, Stats, User } from '../../lib/types';
import { type ChatMessage, chatReducer, emptyChat } from './chatReducer';

const REPLY_TIMEOUT_MS = 10_000;
const RETRY_DELAY_MS = 2_000;

interface HistoryMeta {
    nextCursor: string | null;
}

interface ChatError {
    text: string;
    retry: () => void;
}

export function useChat(user: User) {
    const [chat, dispatch] = useReducer(chatReducer, emptyChat);
    const [online, setOnline] = useState<OnlineUser[]>([]);
    const [stats, setStats] = useState<Stats | null>(null);
    const [isConnected, setIsConnected] = useState(false);
    const [isLoadingOlder, setIsLoadingOlder] = useState(false);
    const [error, setError] = useState<ChatError | null>(null);

    useEffect(() => {
        let retryTimer: number | undefined;
        let isMounted = true;

        async function loadLatest() {
            setError(null);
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
            } catch (reason) {
                setError({ text: getErrorMessage(reason), retry: () => void loadLatest() });
            }
        }

        async function handleClosed(reason?: Error) {
            setIsConnected(false);
            if (socket.active) return;

            try {
                if (reason?.message === 'Account changed') announceAccountChanged();
                else if (!(await refreshSession())) return announceSessionExpired();
            } catch {
                // Network problem: try again below.
            }
            if (isMounted) retryTimer = window.setTimeout(() => socket.connect(), RETRY_DELAY_MS);
        }

        socket.on('connect', () => {
            setIsConnected(true);
            void loadLatest();
        });
        socket.on('connect_error', (reason) => void handleClosed(reason));
        socket.on('disconnect', () => void handleClosed());

        socket.on('message:new', (message) => {
            dispatch({ type: 'message', message: { ...message, status: 'sent' } });
        });
        socket.on('stats:update', setStats);
        socket.on('users:online', setOnline);
        socket.on('account:updated', announceAccountChanged);
        socket.on('user:joined', (joined) => {
            setOnline((users) => [...users.filter(({ id }) => id !== joined.id), joined]);
            dispatch({ type: 'notice', text: `${joined.name} joined` });
        });
        socket.on('user:left', (left) => {
            setOnline((users) => users.filter(({ id }) => id !== left.id));
            dispatch({ type: 'notice', text: `${left.name} left` });
        });

        socket.auth = { userId: user.id };
        socket.connect();

        return () => {
            isMounted = false;
            window.clearTimeout(retryTimer);
            socket.off();
            socket.disconnect();
            socket.sendBuffer = [];
        };
    }, [user.id]);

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
        const before = chat.nextCursor;
        if (!before) return;

        setError(null);
        setIsLoadingOlder(true);
        try {
            const { data, meta } = await api<Message[], HistoryMeta>(
                'GET',
                `/messages?before=${before}`,
            );
            dispatch({ type: 'older', before, messages: data, nextCursor: meta.nextCursor });
        } catch (reason) {
            setError({ text: getErrorMessage(reason), retry: () => void loadOlder() });
        } finally {
            setIsLoadingOlder(false);
        }
    }

    return {
        items: chat.items,
        isLoading: !chat.isLoaded && !error,
        isEmpty: chat.isLoaded && !chat.items.some((item) => item.type === 'message'),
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
