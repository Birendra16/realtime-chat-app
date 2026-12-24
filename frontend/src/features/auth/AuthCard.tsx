import type { ReactNode } from 'react';

interface AuthCardProps {
    title: string;
    subtitle: string;
    children: ReactNode;
}

export function AuthCard({ title, subtitle, children }: AuthCardProps) {
    return (
        <main className="grid min-h-dvh place-items-center bg-backdrop bg-[url(/chat-pattern.svg)] p-4">
            <div className="w-full max-w-md rounded-xl bg-panel px-6 py-8 sm:px-10">
                <header className="mb-8 text-center">
                    <img src="/favicon.svg" alt="" className="mx-auto size-12" />
                    <p className="mt-1 text-sm font-semibold text-accent">Realtime Chat</p>
                    <h1 className="mt-5 text-3xl font-bold">{title}</h1>
                    <p className="mt-1 text-muted">{subtitle}</p>
                </header>
                {children}
            </div>
        </main>
    );
}
