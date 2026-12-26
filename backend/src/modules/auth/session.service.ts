import { Types } from 'mongoose';
import { logger } from '../../config/logger.js';
import { io, sessionRoom, userRoom } from '../../socket/io.js';
import { AppError } from '../../utils/AppError.js';
import { User } from '../users/user.model.js';
import { Session } from './session.model.js';
import {
    REFRESH_TOKEN_SECONDS,
    hashToken,
    readAccessToken,
    readRefreshToken,
    signAccessToken,
    signRefreshToken,
} from './token.js';

export interface Tokens {
    accessToken: string;
    refreshToken?: string;
}

// Two tabs can refresh at the same moment, so the old token is accepted for a few seconds.
const GRACE_PERIOD_MS = 10_000;

const getExpiry = () => new Date(Date.now() + REFRESH_TOKEN_SECONDS * 1000);

export async function createSession(userId: string): Promise<Tokens> {
    const sessionId = new Types.ObjectId();
    const refreshToken = signRefreshToken(sessionId.toString());

    await Session.create({
        _id: sessionId,
        userId,
        tokenHash: hashToken(refreshToken),
        expiresAt: getExpiry(),
    });

    return { accessToken: signAccessToken(userId, sessionId.toString()), refreshToken };
}

export async function findLoggedInUser(accessToken: unknown) {
    const payload = readAccessToken(accessToken);
    if (!payload) throw new AppError(401, 'Please log in');

    const { userId, sessionId } = payload;
    const [user, session] = await Promise.all([
        User.findById(userId),
        Session.exists({ _id: sessionId }),
    ]);
    if (!user || !session) throw new AppError(401, 'Please log in');

    return { user, sessionId };
}

export async function refreshSession(oldToken: unknown): Promise<Tokens> {
    const payload = readRefreshToken(oldToken);
    if (!payload) throw new AppError(401, 'Please log in again');

    const { sessionId } = payload;
    const oldHash = hashToken(oldToken as string);
    const refreshToken = signRefreshToken(sessionId);

    // Find and replace in one step, so only one request can use this token.
    const rotated = await Session.findOneAndUpdate(
        { _id: sessionId, tokenHash: oldHash },
        {
            tokenHash: hashToken(refreshToken),
            previousTokenHash: oldHash,
            rotatedAt: new Date(),
            expiresAt: getExpiry(),
        },
    );
    if (rotated) return { accessToken: signAccessToken(rotated.userId.toString(), sessionId), refreshToken };

    const session = await Session.findById(sessionId);
    if (!session) throw new AppError(401, 'Please log in again');

    const isOtherTab =
        session.previousTokenHash === oldHash &&
        session.rotatedAt &&
        Date.now() - session.rotatedAt.getTime() < GRACE_PERIOD_MS;

    // The other tab already received the new refresh token, and tabs share cookies.
    if (isOtherTab) return { accessToken: signAccessToken(session.userId.toString(), sessionId) };

    // An old token was used again, so it may be stolen. End the session for everyone.
    await removeSession(sessionId);
    logger.warn({ userId: session.userId, sessionId }, 'Refresh token reused, session ended');
    throw new AppError(401, 'Please log in again');
}

// Ending a session also closes its live chat connections.
async function removeSession(sessionId: string): Promise<void> {
    await Session.deleteOne({ _id: sessionId });
    io.in(sessionRoom(sessionId)).disconnectSockets(true);
}

export async function endSession(refreshToken: unknown): Promise<void> {
    const payload = readRefreshToken(refreshToken);
    if (payload) await removeSession(payload.sessionId);
}

export async function endAllSessions(userId: string): Promise<void> {
    await Session.deleteMany({ userId });
    io.in(userRoom(userId)).disconnectSockets(true);
}
