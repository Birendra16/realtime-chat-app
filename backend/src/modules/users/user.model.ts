import { type HydratedDocument, type InferSchemaType, Schema, model } from 'mongoose';

const userSchema = new Schema(
    {
        name: { type: String, required: true },
        email: { type: String, required: true, unique: true },
        passwordHash: { type: String, required: true, select: false },
        role: { type: String, enum: ['user', 'admin'], default: 'user', required: true },
    },
    { timestamps: true },
);

export type UserDocument = HydratedDocument<InferSchemaType<typeof userSchema>>;

export const User = model('User', userSchema);

export function toPublicUser(user: UserDocument) {
    return {
        id: user.id as string,
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt,
    };
}