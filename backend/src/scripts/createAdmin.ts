import mongoose from 'mongoose';
import { connectDatabase } from '../config/database.js';
import { env } from '../config/env.js';
import { User } from '../modules/users/user.model.js';
import { createUserSchema } from '../modules/users/user.schema.js';
import { createUser } from '../modules/users/user.service.js';
import { AppError } from '../utils/AppError.js';
import { parseInput } from '../utils/parseInput.js';

try {
    const input = parseInput(createUserSchema, {
        name: 'Admin',
        email: process.env.ADMIN_EMAIL,
        password: process.env.ADMIN_PASSWORD,
        role: 'admin',
    });

    await connectDatabase(env.MONGODB_URI);
    const existing = await User.findOneAndUpdate({ email: input.email }, { role: 'admin' });
    if (!existing) await createUser(input);

    console.log(existing ? 'Existing user is now an admin' : 'Admin created');
} catch (error) {
    console.error('Could not create the admin:', error instanceof Error ? error.message : error);
    if (error instanceof AppError) console.error(error.errors);
    process.exitCode = 1;
} finally {
    await mongoose.disconnect();
}
