import { type ComponentProps, useId, useState } from 'react';

interface FieldProps extends ComponentProps<'input'> {
    label: string;
    hint?: string;
    error?: string;
}

export function Field({ label, hint, error, type = 'text', ...props }: FieldProps) {
    const id = useId();
    const [isRevealed, setIsRevealed] = useState(false);
    const isPassword = type === 'password';
    const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ');

    return (
        <div>
            <label htmlFor={id} className="mb-1 block text-sm font-medium">
                {label}
            </label>
            <div className="relative">
                <input
                    id={id}
                    type={isPassword && isRevealed ? 'text' : type}
                    aria-invalid={Boolean(error)}
                    aria-describedby={describedBy || undefined}
                    className={`w-full rounded-lg border border-line bg-panel px-3 py-2 placeholder:text-muted aria-invalid:border-danger [&::-ms-reveal]:hidden ${isPassword ? 'pr-11' : ''}`}
                    {...props}
                />
                {isPassword && (
                    <button
                        type="button"
                        aria-label={isRevealed ? 'Hide password' : 'Show password'}
                        onClick={() => setIsRevealed(!isRevealed)}
                        className="absolute inset-y-0 right-0 rounded-lg px-3 text-muted hover:text-ink"
                    >
                        <EyeIcon isCrossed={isRevealed} />
                    </button>
                )}
            </div>
            {hint && (
                <p id={`${id}-hint`} className="mt-1 text-sm text-muted">
                    {hint}
                </p>
            )}
            {error && (
                <p id={`${id}-error`} className="mt-1 text-sm text-danger">
                    {error}
                </p>
            )}
        </div>
    );
}

function EyeIcon({ isCrossed }: { isCrossed: boolean }) {
    return (
        <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            className="size-5 fill-none stroke-current stroke-2"
        >
            <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z" />
            <circle cx="12" cy="12" r="3" />
            {isCrossed && <path d="m4 4 16 16" />}
        </svg>
    );
}
