import { createServer } from 'node:http';
import mongoose from 'mongoose';
import { app } from './app.js';
import { connectDatabase } from './config/database.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { startChat } from './socket/chat.js';
import { io } from './socket/io.js';

// Express and Socket.IO share one server and one port.
const server = createServer(app);
io.attach(server);
startChat();

async function start() {
    await connectDatabase(env.MONGODB_URI);

    server.listen(env.PORT, () => {
        logger.info(`Backend running at http://localhost:${env.PORT}`);
    });
}

// Finish open work before stopping, so a restart does not lose messages.
async function shutdown(signal: string) {
    logger.info(`${signal} received, shutting down`);
    await io.close(); // also closes the HTTP server
    await mongoose.disconnect();
    process.exit(0);
}

function exitWithError(error: unknown) {
    logger.fatal(`Backend stopped: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
}

for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => void shutdown(signal).catch(exitWithError));
}

start().catch(exitWithError);
