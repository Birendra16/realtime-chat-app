import { Avatar } from '../../components/Avatar';
import { formatTime } from './chatDates';
import type { ChatMessage } from './chatReducer';

interface MessageBubbleProps {
    message: ChatMessage;
    isOwn: boolean;
    isGroupStart: boolean;
    isGroupEnd: boolean;
    onRetry: (message: ChatMessage) => void;
}

export function MessageBubble(props: MessageBubbleProps) {
    const { message, isOwn, isGroupStart, isGroupEnd, onRetry } = props;
    const { text, sender, createdAt, status, error } = message;

    return (
        <div className={`flex gap-2 ${isGroupStart ? 'mt-4' : 'mt-1'}`}>
            {!isOwn && (
                <div className="w-8 shrink-0">
                    {isGroupStart && <Avatar id={sender.id} name={sender.name} />}
                </div>
            )}
            <div className={`flex min-w-0 flex-1 flex-col ${isOwn ? 'items-end' : 'items-start'}`}>
                {isGroupStart && !isOwn && (
                    <span className="mb-1 max-w-full truncate text-sm font-semibold">
                        {sender.name}
                    </span>
                )}
                <p
                    className={`max-w-[85%] rounded-xl px-3 py-1.5 wrap-anywhere whitespace-pre-wrap ${isOwn ? 'bg-accent text-accent-ink' : 'border border-line bg-panel'
                        } ${status === 'sending' ? 'opacity-60' : ''}`}
                >
                    {text}
                </p>
                {status === 'failed' && (
                    <p role="alert" className="mt-0.5 text-xs text-danger">
                        {error}{' '}
                        <button
                            type="button"
                            className="font-semibold underline"
                            onClick={() => onRetry(message)}
                        >
                            Try again
                        </button>
                    </p>
                )}
                {status === 'sending' && <span className="mt-0.5 text-xs text-muted">Sending…</span>}
                {status === 'sent' && isGroupEnd && (
                    <time dateTime={createdAt} className="mt-0.5 text-xs text-muted">
                        {formatTime(createdAt)}
                    </time>
                )}
            </div>
        </div>
    );
}
