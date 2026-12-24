import { mongo } from 'mongoose';
import type { UserDocument } from '../users/user.model.js';
import { Message, toPublicMessage } from './message.model.js';
import type { ListMessagesInput, SendMessageInput } from './message.schema.js';

const DUPLICATE_KEY = 11000;

export async function saveMessage(sender: UserDocument, input: SendMessageInput) {
    const { text, clientId } = input;

    try {
        const message = await Message.create({
            senderId: sender._id,
            senderName: sender.name,
            text,
            clientId,
        });
        return { message: toPublicMessage(message), isNew: true };
    } catch (error) {
        const isRetry = error instanceof mongo.MongoServerError && error.code === DUPLICATE_KEY;
        const saved = isRetry && (await Message.findOne({ senderId: sender._id, clientId }));
        if (!saved) throw error;

        return { message: toPublicMessage(saved), isNew: false };
    }
}

export async function listMessages({ before, limit }: ListMessagesInput) {
    // Ask for one extra message to find out whether older ones exist.
    const found = await Message.find(before ? { _id: { $lt: before } } : {})
        .sort({ _id: -1 })
        .limit(limit + 1)
        .lean();

    const hasMore = found.length > limit;
    // Newest first is fast to read, but a chat shows the oldest at the top.
    const messages = found.slice(0, limit).reverse().map(toPublicMessage);

    return { messages, meta: { limit, nextCursor: hasMore ? messages[0]?.id : null } };
}
