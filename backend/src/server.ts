import { app } from './app.js';
import { connectDatabase } from './config/database.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';

async function start() {
    await connectDatabase(env.MONGODB_URI)

    app.listen(env.PORT, () => {
        logger.info(`Backend running at http://localhost:${env.PORT}`);
    });
}

start().catch((error: unknown) => {
    logger.fatal(`Backend failed to start: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
})



