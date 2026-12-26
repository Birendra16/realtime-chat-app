import { type Ref, type UIEvent, useState } from 'react';
import { Button } from '../../components/Button';
import { MessageBubble } from './MessageBubble';
import { formatDay, isCloseInTime, isSameDay } from './chatDates';
import type { ChatItem, ChatMessage } from './chatReducer';

const NEAR_BOTTOM_PX = 50;

interface MessageListProps {
    ref: Ref<HTMLDivElement>;
    items: ChatItem[];
    userId: string;
    isLoading: boolean;
    isEmpty: boolean;
    hasOlder: boolean;
    isLoadingOlder: boolean;
    onLoadOlder: () => void;
    onRetry: (message: ChatMessage) => void;
    onShowNewest: () => void;
}

function isSameGroup(first: ChatItem | undefined, second: ChatItem | undefined): boolean {
    if (first?.type !== 'message' || second?.type !== 'message') return false;

    const [a, b] = [first.message, second.message];
    return (
        a.sender.id === b.sender.id &&
        isSameDay(a.createdAt, b.createdAt) &&
        isCloseInTime(a.createdAt, b.createdAt)
    );
}

function findDayStarts(items: ChatItem[]): Set<string> {
    const starts = new Set<string>();
    let previousDate = '';

    for (const item of items) {
        if (item.type !== 'message') continue;
        const { createdAt } = item.message;
        if (!previousDate || !isSameDay(previousDate, createdAt)) starts.add(item.key);
        previousDate = createdAt;
    }

    return starts;
}

export function MessageList(props: MessageListProps) {
    const { ref, items, userId, hasOlder, isLoadingOlder, onLoadOlder, onRetry } = props;
    const newestKey = items.findLast((item) => item.type === 'message')?.key ?? '';
    const [lastSeenKey, setLastSeenKey] = useState<string | null>(null);
    const hasUnseen = lastSeenKey !== null && lastSeenKey !== newestKey;

    function handleScroll(event: UIEvent<HTMLDivElement>) {
        const isAtBottom = event.currentTarget.scrollTop > -NEAR_BOTTOM_PX;
        setLastSeenKey((key) => (isAtBottom ? null : (key ?? newestKey)));
    }

    const dayStarts = findDayStarts(items);

    return (
        <div className="relative flex min-h-0 flex-1 flex-col">
            <div
                ref={ref}
                onScroll={handleScroll}
                role="log"
                aria-label="Messages"
                tabIndex={0}
                className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto px-4 pb-4"
            >
                <div className="mx-auto mb-auto w-full max-w-3xl">
                    {hasOlder && (
                        <div className="pt-4 text-center [overflow-anchor:none]">
                            <Button look="plain" disabled={isLoadingOlder} onClick={onLoadOlder}>
                                {isLoadingOlder ? 'Loading…' : 'Load older messages'}
                            </Button>
                        </div>
                    )}
                    {props.isLoading && (
                        <p className="py-12 text-center text-muted">Loading messages…</p>
                    )}
                    {props.isEmpty && (
                        <p className="py-12 text-center text-muted">
                            No messages yet. Say hello to start the chat.
                        </p>
                    )}
                    {items.map((item, index) => {
                        if (item.type === 'notice') {
                            return (
                                <p key={item.key} className="mt-4 text-center text-xs text-muted">
                                    {item.text}
                                </p>
                            );
                        }

                        const { message } = item;

                        return (
                            <div key={item.key}>
                                {dayStarts.has(item.key) && (
                                    <h2 className="mt-6 flex items-center gap-3 text-xs font-semibold text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
                                        {formatDay(message.createdAt)}
                                    </h2>
                                )}
                                <MessageBubble
                                    message={message}
                                    isOwn={message.sender.id === userId}
                                    isGroupStart={!isSameGroup(items[index - 1], item)}
                                    isGroupEnd={!isSameGroup(item, items[index + 1])}
                                    onRetry={onRetry}
                                />
                            </div>
                        );
                    })}
                </div>
            </div>
            {hasUnseen && (
                <Button
                    className="absolute bottom-3 left-1/2 -translate-x-1/2 shadow-lg"
                    onClick={props.onShowNewest}
                >
                    New messages
                </Button>
            )}
        </div>
    );
}
