import { z } from 'zod';

export const sendMessageSchema = z.strictObject({
    text: z.string().trim().min(1, 'Message cannot be empty').max(1000, 'Message is too long'),
    clientId: z.uuid(),
});

export const listMessagesSchema = z.object({
    before: z.string().regex(/^[0-9a-f]{24}$/, 'Invalid message ID').optional(),
    limit: z.coerce.number().int().min(1).max(100).default(50),
});

export type SendMessageInput = z.infer<typeof sendMessageSchema>;
export type ListMessagesInput = z.infer<typeof listMessagesSchema>;
