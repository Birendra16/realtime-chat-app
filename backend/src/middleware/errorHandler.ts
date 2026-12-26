import type { ErrorRequestHandler, RequestHandler } from 'express';
import { AppError } from '../utils/AppError.js';

export const notFound: RequestHandler = (req) => {
    throw new AppError(404, `Route not found: ${req.method} ${req.path}`);
};

export function toAppError(error: unknown): AppError {
    if (error instanceof AppError) return error;

    if (error instanceof Error && 'status' in error) {
        if (error.status === 400) return new AppError(400, 'Invalid request');
        if (error.status === 413) return new AppError(413, 'Request is too large');
        if (error.status === 415) return new AppError(415, 'Unsupported content type');
    }

    return new AppError(500, 'Something went wrong');
}

export const errorHandler: ErrorRequestHandler = (error, req, res, next) => {
    if (res.headersSent) {
        next(error);
        return;
    }

    const { statusCode, message, errors } = toAppError(error);

    if (statusCode === 500) req.log.error({ err: error }, 'Unexpected error');

    res.status(statusCode).json({ success: false, message, errors, requestId: req.id });
};