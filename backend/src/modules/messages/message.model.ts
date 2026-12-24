import { type InferSchemaType, Schema, type Types, model } from 'mongoose';

const messageSchema = new Schema(
    {
        senderId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        // Saved with the message, so history needs no user lookups and survives deleted users.
        senderName: { type: String, required: true },
        text: { type: String, required: true },
        // Created by the browser. Sending the same message again reuses the same ID.
        clientId: { type: String, required: true },
    },
    { timestamps: { createdAt: true, updatedAt: false } },
);

messageSchema.index({ senderId: 1, clientId: 1 }, { unique: true });

type MessageData = InferSchemaType<typeof messageSchema> & { _id: Types.ObjectId };

export const Message = model('Message', messageSchema);

export function toPublicMessage(message: MessageData) {
    return {
        id: message._id.toString(),
        clientId: message.clientId,
        text: message.text,
        sender: { id: message.senderId.toString(), name: message.senderName },
        createdAt: message.createdAt.toISOString(),
    };
}

export type PublicMessage = ReturnType<typeof toPublicMessage>;
