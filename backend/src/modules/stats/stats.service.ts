import { logger } from '../../config/logger.js';
import { io } from '../../socket/io.js';
import { Message } from '../messages/message.model.js';
import { User } from '../users/user.model.js';

export async function getStats() {
    // Reads the stored count instead of counting every document.
    const [totalMessages, totalUsers] = await Promise.all([
        Message.estimatedDocumentCount(),
        User.estimatedDocumentCount(),
    ]);

    return { totalMessages, totalUsers };
}

export type Stats = Awaited<ReturnType<typeof getStats>>;

// Never throws: a failed update must not break the action that caused it.
export async function broadcastStats(): Promise<void> {
    try {
        io.emit('stats:update', await getStats());
    } catch (error) {
        logger.error({ err: error }, 'Could not send totals');
    }
}
