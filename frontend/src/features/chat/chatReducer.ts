import type { Message } from '../../lib/types';

export interface ChatMessage extends Message {
    status: 'sent' | 'sending' | 'failed';
    error?: string;
}

type MessageItem = { type: 'message'; key: string; message: ChatMessage };

export type ChatItem = MessageItem | { type: 'notice'; key: string; text: string };

export interface ChatState {
    items: ChatItem[];
    nextCursor: string | null;
    isLoaded: boolean;
}

export type ChatAction =
    | { type: 'latest'; messages: Message[]; nextCursor: string | null }
    | { type: 'older'; before: string; messages: Message[]; nextCursor: string | null }
    | { type: 'message'; message: ChatMessage }
    | { type: 'notice'; text: string };

export const emptyChat: ChatState = { items: [], nextCursor: null, isLoaded: false };

function toItem(message: ChatMessage): MessageItem {
    return { type: 'message', key: `${message.sender.id}:${message.clientId}`, message };
}

const toSentItem = (message: Message) => toItem({ ...message, status: 'sent' });

const isSent = (item: ChatItem): item is MessageItem =>
    item.type === 'message' && item.message.status === 'sent';

function addSentMessage(items: ChatItem[], next: MessageItem): ChatItem[] {
    const { id } = next.message;
    const others = items.filter((item) => item.key !== next.key);
    const lastOlder = others.findLastIndex((item) => isSent(item) && item.message.id < id);
    const firstNewer = others.findIndex((item) => isSent(item) && item.message.id > id);

    let index = items.findIndex((item) => item.key === next.key);
    if (index === -1) index = others.length;
    if (index <= lastOlder) index = lastOlder + 1;
    if (firstNewer !== -1 && index > firstNewer) index = firstNewer;

    return others.toSpliced(index, 0, next);
}

export function chatReducer(state: ChatState, action: ChatAction): ChatState {
    switch (action.type) {
        case 'latest': {
            const latest = action.messages.map(toSentItem);
            const keys = new Set(latest.map((item) => item.key));
            const firstId = action.messages[0]?.id ?? '';
            const lastId = action.messages.at(-1)?.id ?? '';
            const others = state.items.filter((item) => !keys.has(item.key));

            const hasNoGap = state.isLoaded && state.items.some((item) => item.key === latest[0]?.key);
            const older = others.filter((item) => hasNoGap && isSent(item) && item.message.id < firstId);
            const newer = others.filter((item) => isSent(item) && item.message.id > lastId);
            const unsent = others.filter((item) => item.type === 'message' && !isSent(item));

            return {
                items: [...older, ...latest, ...newer, ...unsent],
                nextCursor: hasNoGap ? state.nextCursor : action.nextCursor,
                isLoaded: true,
            };
        }

        case 'older':
            if (action.before !== state.nextCursor) return state;
            return {
                ...state,
                items: [...action.messages.map(toSentItem), ...state.items],
                nextCursor: action.nextCursor,
            };

        case 'message': {
            const next = toItem(action.message);
            const current = state.items.find((item) => item.key === next.key);

            if (current && isSent(current)) return state;
            if (action.message.status === 'sent') {
                return { ...state, items: addSentMessage(state.items, next) };
            }
            if (!current) return { ...state, items: [...state.items, next] };
            return {
                ...state,
                items: state.items.map((item) => (item.key === next.key ? next : item)),
            };
        }

        case 'notice': {
            const notice: ChatItem = {
                type: 'notice',
                key: crypto.randomUUID(),
                text: action.text,
            };
            return { ...state, items: [...state.items, notice] };
        }
    }
}
