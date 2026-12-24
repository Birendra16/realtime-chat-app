import { type KeyboardEvent, useState } from 'react';
import { Button } from '../../components/Button';

const MAX_LENGTH = 1000;

export function MessageInput({ onSend }: { onSend: (text: string) => void }) {
    const [text, setText] = useState('');
    const message = text.trim();

    function send() {
        if (!message) return;
        onSend(message);
        setText('');
    }

    function handleKeyDown(event: KeyboardEvent) {
        if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
        event.preventDefault();
        send();
    }

    return (
        <form
            className="border-t border-line bg-panel px-4 py-3"
            onSubmit={(event) => {
                event.preventDefault();
                send();
            }}
        >
            <div className="mx-auto flex max-w-3xl items-end gap-2">
                <textarea
                    aria-label="Message"
                    placeholder="Write a message"
                    rows={1}
                    maxLength={MAX_LENGTH}
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    onKeyDown={handleKeyDown}
                    className="field-sizing-content max-h-40 min-h-10 flex-1 resize-none rounded-lg border border-line bg-page px-3 py-2"
                />
                <Button type="submit" disabled={!message} className="h-10">
                    Send
                </Button>
            </div>
            {text.length > MAX_LENGTH - 100 && (
                <p className="mx-auto mt-1 max-w-3xl text-xs text-muted">
                    {MAX_LENGTH - text.length} characters left
                </p>
            )}
        </form>
    );
}
