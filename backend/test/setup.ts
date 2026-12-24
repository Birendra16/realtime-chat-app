import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import { afterAll, beforeAll, beforeEach, inject } from 'vitest';

// Test files run at the same time, so each one gets its own database.
beforeAll(async () => {
    await mongoose.connect(inject('mongoUri'), { dbName: randomUUID() });
    await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
});

beforeEach(async () => {
    const collections = Object.values(mongoose.connection.collections);
    await Promise.all(collections.map((collection) => collection.deleteMany()));
});

afterAll(() => mongoose.disconnect());
