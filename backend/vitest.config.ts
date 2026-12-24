import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        include: ['test/**/*.test.ts'],
        globalSetup: 'test/globalSetup.ts',
        setupFiles: 'test/setup.ts',
        // These win over the values in .env, so the tests never use the real database.
        env: {
            NODE_ENV: 'test',
            LOG_LEVEL: 'silent',
            FRONTEND_URL: 'http://localhost:5173',
            MONGODB_URI: 'mongodb://not-used-in-tests',
            JWT_ACCESS_SECRET: 'access-secret-used-only-in-tests',
            JWT_REFRESH_SECRET: 'refresh-secret-used-only-in-tests',
        },
    },
});
