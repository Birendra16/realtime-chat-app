import { existsSync } from "fs";
import z from "zod";

if (existsSync('.env')) process.loadEnvFile('.env');

const envSchema = z.object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(0),
    LOG_LEVEL: z.enum(['error', 'warn', 'info', 'debug', 'silent']).default('info'),
    FRONTEND_URL: z
        .url({ protocol: /^https?$/, error: 'must be a URL starting with http:// or https://' })
        .transform((url) => new URL(url).origin),
    MONGODB_URI: z
        .string({ error: 'is required' })
        .regex(/^mongodb(\+srv)?:\/\/.+/, 'must start with mongodb:// or mongodb+srv://'),
    JWT_ACCESS_SECRET: z.string({ error: 'is required' }).min(32, 'must be at least 32 characters'),
    JWT_REFRESH_SECRET: z.string({ error: 'is required' }).min(32, 'must be at least 32 characters'),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
    console.error('Invalid settings in .env:');
    for (const issue of result.error.issues) {
        console.error(` - ${issue.path.join('.')}: ${issue.message}`);
    }
    process.exit(1);
}

export const env = result.data;