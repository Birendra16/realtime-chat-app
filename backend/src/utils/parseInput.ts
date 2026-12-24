import z from "zod";
import { AppError } from "./AppError.js";

export function parseInput<T extends z.ZodType>(schema: T, input: unknown): z.infer<T> {
    const result = schema.safeParse(input);

    if (!result.success) {
        const errors = result.error.issues.map((issue) => ({
            field: issue.path.join('.'),
            message: issue.message,
        }))
        throw new AppError(400, 'Validation failed', errors)
    }

    return result.data
}