import mongoose from "mongoose";
import { logger } from "./logger.js";


export async function connectDatabase(uri: string): Promise<void> {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000 });
    logger.info(`MongoDB connected: ${mongoose.connection.name}`)
}

export function isDatabaseConnected(): boolean {
    return mongoose.connection.readyState === mongoose.ConnectionStates.connected;
}