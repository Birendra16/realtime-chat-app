import type { Response } from 'express';

export function sendSuccess(
    res: Response,
    statusCode: number,
    message: string,
    data?: unknown,
    meta?: Record<string, unknown>,
): void {
    res.status(statusCode).json({
        success: true,
        message,
        data,
        meta
    });
}