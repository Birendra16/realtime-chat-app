import type { Message } from '../../lib/types';

export interface ChatMessage extends Message {
    status: 'sent' | 'sending' | 'failed';
    error?: string;
}

export type ChatItem =
    | { type: 'message'; key: string; message: ChatMessage }
    | { type: 'notice'; key: string; text: string };

export interface ChatState {
    items: ChatItem[];
    nextCursor: string | null;
}

export type ChatAction =
    | { type: 'latest'; messages: Message[]; nextCursor: string | null }
    | { type: 'older'; messages: Message[]; nextCursor: string | null }
    | { type: 'message'; message: ChatMessage }
    | { type: 'notice'; text: string };

export const emptyChat: ChatState = { items: [], nextCursor: null };

function toItem(message: ChatMessage): ChatItem {
    return { type: 'message', key: `${message.sender.id}:${message.clientId}`, message };
}

const toSentItem = (message: Message) => toItem({ ...message, status: 'sent' });

export function chatReducer(state: ChatState, action: ChatAction): ChatState {
    switch (action.type) {
        case 'latest': {
            const latest = action.messages.map(toSentItem);
            const keys = new Set(latest.map((item) => item.key));
            const lastId = action.messages.at(-1)?.id ?? '';
            const extra = state.items.filter(
                (item) =>
                    item.type === 'message' &&
                    !keys.has(item.key) &&
                    (item.message.status !== 'sent' || item.message.id > lastId),
            );
            return { items: [...latest, ...extra], nextCursor: action.nextCursor };
        }

        case 'older':
            return {
                items: [...action.messages.map(toSentItem), ...state.items],
                nextCursor: action.nextCursor,
            };

        case 'message': {
            const next = toItem(action.message);
            const current = state.items.find((item) => item.key === next.key);

            if (!current) return { ...state, items: [...state.items, next] };
            if (current.type === 'message' && current.message.status === 'sent') return state;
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
