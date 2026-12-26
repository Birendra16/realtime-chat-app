import bcrypt from 'bcrypt';
import { mongo } from 'mongoose';
import { io, userRoom } from '../../socket/io.js';
import { getOnlineUsers, renameOnlineUser } from '../../socket/presence.js';
import { AppError } from '../../utils/AppError.js';
import { endAllSessions } from '../auth/session.service.js';
import { User, type UserDocument } from './user.model.js';
import type { CreateUserInput, ListUsersInput, UpdateUserInput } from './user.schema.js';

const HASH_ROUNDS = 12;
const DUPLICATE_KEY = 11000;

export const hashPassword = (password: string) => bcrypt.hash(password, HASH_ROUNDS);

function handleDuplicateEmail(error: unknown): never {
    if (error instanceof mongo.MongoServerError && error.code === DUPLICATE_KEY) {
        throw new AppError(409, 'Email is already registered', [
            { field: 'email', message: 'Email is already registered' },
        ]);
    }
    throw error;
}

export async function createUser(input: CreateUserInput): Promise<UserDocument> {
    const { password, ...details } = input;
    const passwordHash = await hashPassword(password);

    return User.create({ ...details, passwordHash }).catch(handleDuplicateEmail);
}

export async function listUsers({ page, limit }: ListUsersInput) {
    const [users, total] = await Promise.all([
        User.find()
            .sort({ _id: -1 }) // newest first
            .skip((page - 1) * limit)
            .limit(limit),
        User.countDocuments(),
    ]);

    return { users, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

export async function getUser(id: string): Promise<UserDocument> {
    const user = await User.findById(id);
    if (!user) throw new AppError(404, 'User not found');
    return user;
}

export async function updateUser(
    currentUser: UserDocument,
    id: string,
    input: UpdateUserInput,
): Promise<UserDocument> {
    // Admins cannot change their own role, so there is always at least one admin.
    const canChangeRole = currentUser.role === 'admin' && currentUser.id !== id;
    if (input.role && !canChangeRole) throw new AppError(403, 'You cannot change this role');

    const user = await User.findByIdAndUpdate(id, input, { returnDocument: 'after' }).catch(
        handleDuplicateEmail,
    );
    if (!user) throw new AppError(404, 'User not found');

    if (renameOnlineUser(id, user.name)) io.emit('users:online', getOnlineUsers());
    io.in(userRoom(id)).emit('account:updated');
    return user;
}

export async function deleteUser(currentUser: UserDocument, id: string): Promise<void> {
    if (currentUser.role === 'admin' && currentUser.id === id) {
        throw new AppError(403, 'Admins cannot delete their own account');
    }

    const user = await User.findByIdAndDelete(id);
    if (!user) throw new AppError(404, 'User not found');
    await endAllSessions(id);
}
