import bcrypt from 'bcrypt';
import { AppError } from '../../utils/AppError.js';
import { User, type UserDocument } from '../users/user.model.js';
import { hashPassword } from '../users/user.service.js';
import type { ChangePasswordInput, LoginInput } from './auth.schema.js';
import { endAllSessions } from './session.service.js';

// Compared when the email does not exist, so both cases take the same time.
const dummyHash = await hashPassword('no-user-has-this-password');

export async function checkLogin(input: LoginInput): Promise<UserDocument> {
    const user = await User.findOne({ email: input.email }).select('+passwordHash');
    const isCorrect = await bcrypt.compare(input.password, user?.passwordHash ?? dummyHash);

    if (!user || !isCorrect) throw new AppError(401, 'Incorrect email or password');

    return user;
}

export async function changePassword(userId: string, input: ChangePasswordInput): Promise<void> {
    const user = await User.findById(userId).select('+passwordHash');
    if (!user) throw new AppError(404, 'User not found');

    if (!(await bcrypt.compare(input.currentPassword, user.passwordHash))) {
        throw new AppError(400, 'Current password is incorrect', [
            { field: 'currentPassword', message: 'Current password is incorrect' },
        ]);
    }

    user.passwordHash = await hashPassword(input.newPassword);
    await user.save();
    // Log out every device, in case someone else knew the old password.
    await endAllSessions(userId);
}
