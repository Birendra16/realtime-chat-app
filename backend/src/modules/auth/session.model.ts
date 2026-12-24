import { Schema, model } from 'mongoose';

// One document per logged-in device.
const sessionSchema = new Schema(
    {
        userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
        tokenHash: { type: String, required: true },
        previousTokenHash: { type: String },
        rotatedAt: { type: Date },
        expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
    },
    { timestamps: true },
);

export const Session = model('Session', sessionSchema);