import bcrypt from 'bcrypt';
import { mongo } from 'mongoose';
import { AppError } from '../../utils/AppError.js';
import { User, type UserDocument } from '../users/user.model.js';
import type { LoginInput, RegisterInput } from './auth.schema.js';

const HASH_ROUNDS = 12;
const DUPLICATE_KEY = 11000;

// Compared when the email does not exist, so both cases take the same time.
const dummyHash = await bcrypt.hash('no-user-has-this-password', HASH_ROUNDS);

export async function registerUser(input: RegisterInput): Promise<UserDocument> {
    const { name, email, password } = input;
    const passwordHash = await bcrypt.hash(password, HASH_ROUNDS);

    try {
        return await User.create({ name, email, passwordHash });
    } catch (error) {
        if (error instanceof mongo.MongoServerError && error.code === DUPLICATE_KEY) {
            throw new AppError(409, 'Email is already registered', [
                { field: 'email', message: 'Email is already registered' },
            ]);
        }
        throw error;
    }
}

export async function checkLogin(input: LoginInput): Promise<UserDocument> {
    const user = await User.findOne({ email: input.email }).select('+passwordHash');
    const isCorrect = await bcrypt.compare(input.password, user?.passwordHash ?? dummyHash);

    if (!user || !isCorrect) throw new AppError(401, 'Incorrect email or password');

    return user;
}