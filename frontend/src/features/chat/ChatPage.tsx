import { useRef, useState } from 'react';
import type { User } from '../../lib/types';
import { useAuth } from '../auth/auth-context';
import { ChatDetails } from './ChatDetails';
import { MessageInput } from './MessageInput';
import { MessageList } from './MessageList';
import { useChat } from './useChat';

export function ChatPage() {
    const { user } = useAuth();
    return user && <ChatRoom key={user.id} user={user} />;
}

function ChatRoom({ user }: { user: User }) {
    const chat = useChat(user);
    const listRef = useRef<HTMLDivElement>(null);
    const [showDetails, setShowDetails] = useState(false); // phones only

    const showNewest = () => listRef.current?.scrollTo({ top: 0 });

    return (
        <div className="flex h-full max-md:flex-col">
            <div className="flex items-center justify-between border-b border-line bg-panel px-4 py-2 md:hidden">
                <h1 className="font-bold">Group chat</h1>
                <button
                    type="button"
                    aria-expanded={showDetails}
                    aria-controls="chat-details"
                    className="text-sm font-semibold text-accent"
                    onClick={() => setShowDetails(!showDetails)}
                >
                    {showDetails ? 'Hide details' : `${chat.online.length} online`}
                </button>
            </div>
            <aside
                id="chat-details"
                aria-label="Chat details"
                className={`shrink-0 overflow-y-auto border-line bg-panel max-md:max-h-64 max-md:border-b md:order-last md:w-64 md:border-l ${showDetails ? '' : 'max-md:hidden'
                    }`}
            >
                <ChatDetails stats={chat.stats} online={chat.online} userId={user.id} />
            </aside>
            <section className="flex min-h-0 min-w-0 flex-1 flex-col">
                <h1 className="sr-only max-md:hidden">Group chat</h1>
                {!chat.isConnected && (
                    <p role="status" className="bg-panel py-1 text-center text-sm font-semibold text-danger">
                        Connecting…
                    </p>
                )}
                {chat.error && (
                    <p role="alert" className="px-4 py-2 text-center text-sm text-danger">
                        {chat.error.text}{' '}
                        <button
                            type="button"
                            className="font-semibold underline"
                            onClick={chat.error.retry}
                        >
                            Try again
                        </button>
                    </p>
                )}
                <MessageList
                    ref={listRef}
                    items={chat.items}
                    userId={user.id}
                    isLoading={chat.isLoading}
                    isEmpty={chat.isEmpty}
                    hasOlder={chat.hasOlder}
                    isLoadingOlder={chat.isLoadingOlder}
                    onLoadOlder={chat.loadOlder}
                    onRetry={chat.retryMessage}
                    onShowNewest={showNewest}
                />
                <MessageInput
                    onSend={(text) => {
                        chat.sendMessage(text);
                        showNewest();
                    }}
                />
            </section>
        </div>
    );
}
