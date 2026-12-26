import { describe, expect, it } from 'vitest';
import type { Message } from '../../lib/types';
import { type ChatMessage, chatReducer, emptyChat } from './chatReducer';

const saved = (id: string): Message => ({
    id,
    clientId: `client-${id}`,
    text: `message ${id}`,
    sender: { id: 'asha', name: 'Asha' },
    createdAt: '2026-01-01T10:00:00.000Z',
});
const withStatus = (id: string, status: ChatMessage['status']) => ({ ...saved(id), status });

const show = (state: typeof emptyChat) =>
    state.items.map((item) =>
        item.type === 'message' ? `${item.message.id} ${item.message.status}` : item.text,
    );

it('replaces my "sending" message when the server confirms it', () => {
    let state = chatReducer(emptyChat, { type: 'message', message: withStatus('1', 'sending') });
    state = chatReducer(state, { type: 'message', message: withStatus('1', 'sent') });

    expect(show(state)).toEqual(['1 sent']);
});

it('shows a message once when the reply and the live event both arrive', () => {
    let state = chatReducer(emptyChat, { type: 'message', message: withStatus('1', 'sent') });
    state = chatReducer(state, { type: 'message', message: withStatus('1', 'sent') });
    state = chatReducer(state, { type: 'message', message: withStatus('1', 'failed') });

    expect(show(state)).toEqual(['1 sent']);
});

it('puts older messages above the current ones', () => {
    const state = chatReducer(
        chatReducer(emptyChat, { type: 'latest', messages: [saved('3')], nextCursor: '3' }),
        { type: 'older', before: '3', messages: [saved('1'), saved('2')], nextCursor: null },
    );

    expect(show(state)).toEqual(['1 sent', '2 sent', '3 sent']);
    expect(state.nextCursor).toBeNull();
});

it('keeps a failed message after reconnecting', () => {
    let state = chatReducer(emptyChat, { type: 'message', message: withStatus('9', 'failed') });
    state = chatReducer(state, { type: 'latest', messages: [saved('1')], nextCursor: null });

    expect(show(state)).toEqual(['1 sent', '9 failed']);
});

it('moves a message sent again below the messages that were saved before it', () => {
    const mine = withStatus('5', 'failed');
    let state = chatReducer(emptyChat, { type: 'message', message: { ...mine, id: 'temporary' } });
    state = chatReducer(state, { type: 'message', message: withStatus('4', 'sent') });
    state = chatReducer(state, { type: 'message', message: { ...mine, status: 'sent' } });

    expect(show(state)).toEqual(['4 sent', '5 sent']);
});

it('keeps two messages in the order I wrote them while they are confirmed', () => {
    let state = chatReducer(emptyChat, { type: 'message', message: withStatus('1', 'sending') });
    state = chatReducer(state, { type: 'message', message: withStatus('2', 'sending') });
    state = chatReducer(state, { type: 'message', message: withStatus('1', 'sent') });

    expect(show(state)).toEqual(['1 sent', '2 sending']);
});

describe('after reconnecting', () => {
    const page = (ids: string[], nextCursor: string | null) =>
        ({ type: 'latest', messages: ids.map(saved), nextCursor }) as const;
    const withOlder = chatReducer(chatReducer(emptyChat, page(['3', '4'], '3')), {
        type: 'older',
        before: '3',
        messages: [saved('1'), saved('2')],
        nextCursor: '1',
    });

    it('keeps the older messages that were already loaded', () => {
        const state = chatReducer(withOlder, page(['4', '5'], '4'));

        expect(show(state)).toEqual(['1 sent', '2 sent', '3 sent', '4 sent', '5 sent']);
        expect(state.nextCursor).toBe('1');
    });

    it('starts again from the newest page when messages between were missed', () => {
        const live = chatReducer(withOlder, { type: 'message', message: withStatus('9', 'sent') });
        const state = chatReducer(live, page(['8', '9'], '8'));

        expect(show(state)).toEqual(['8 sent', '9 sent']);
        expect(state.nextCursor).toBe('8');
    });

    it('ignores an older page that was asked for before the list changed', () => {
        const state = chatReducer(withOlder, page(['8', '9'], '8'));

        expect(
            chatReducer(state, { type: 'older', before: '1', messages: [saved('0')], nextCursor: null }),
        ).toBe(state);
    });
});
