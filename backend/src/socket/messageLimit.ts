const WINDOW_MS = 10_000;
const MAX_MESSAGES = 10;

const sentTimes = new Map<string, number[]>();

// Counted per user, not per connection, so opening more tabs does not help a spammer.
export function isSendingTooFast(userId: string): boolean {
    const now = Date.now();
    const recent = (sentTimes.get(userId) ?? []).filter((time) => now - time < WINDOW_MS);
    const isTooFast = recent.length >= MAX_MESSAGES;

    if (!isTooFast) recent.push(now);
    sentTimes.set(userId, recent);

    return isTooFast;
}
