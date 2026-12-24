import { MongoMemoryServer } from 'mongodb-memory-server-core';
import type { TestProject } from 'vitest/node';

declare module 'vitest' {
    interface ProvidedContext {
        mongoUri: string;
    }
}

// Starts one temporary MongoDB for the whole test run. The first run downloads it,
// and version 7 is a smaller download than version 8.
export default async function startDatabase(project: TestProject) {
    const server = await MongoMemoryServer.create({ binary: { version: '7.0.14' } });
    project.provide('mongoUri', server.getUri());

    return () => server.stop();
}
