import type { OnlineUser } from './io.js';

interface OnlineEntry {
    user: OnlineUser;
    connections: number;
    leaveTimer?: NodeJS.Timeout;
}

// Refreshing the page disconnects for a moment, so wait before saying "left".
const LEAVE_DELAY_MS = 3_000;

const online = new Map<string, OnlineEntry>();

// Returns true only when the user was offline, so a second tab is not a new "join".
export function addConnection(user: OnlineUser): boolean {
    const entry = online.get(user.id);

    if (entry) {
        clearTimeout(entry.leaveTimer);
        entry.connections += 1;
        return false;
    }

    online.set(user.id, { user, connections: 1 });
    return true;
}

export function renameOnlineUser(userId: string, name: string): boolean {
    const entry = online.get(userId);
    if (!entry || entry.user.name === name) return false;

    entry.user = { id: userId, name };
    return true;
}

export function removeConnection(userId: string, onLeft: (user: OnlineUser) => void): void {
    const entry = online.get(userId);
    if (!entry) return;

    entry.connections -= 1;
    if (entry.connections > 0) return;

    entry.leaveTimer = setTimeout(() => {
        online.delete(userId);
        onLeft(entry.user);
    }, LEAVE_DELAY_MS);
}

export function getOnlineUsers(): OnlineUser[] {
    return [...online.values()].map((entry) => entry.user);
}
