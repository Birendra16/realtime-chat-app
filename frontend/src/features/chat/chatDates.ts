const GROUP_GAP_MS = 5 * 60 * 1000;

export function isSameDay(first: string, second: string): boolean {
    return new Date(first).toDateString() === new Date(second).toDateString();
}

export function isCloseInTime(first: string, second: string): boolean {
    return Math.abs(Date.parse(second) - Date.parse(first)) < GROUP_GAP_MS;
}

export function formatTime(value: string): string {
    return new Date(value).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

export function formatDay(value: string): string {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    if (isSameDay(value, new Date().toISOString())) return 'Today';
    if (isSameDay(value, yesterday.toISOString())) return 'Yesterday';
    return new Date(value).toLocaleDateString(undefined, {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    });
}
