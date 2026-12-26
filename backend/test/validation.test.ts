import { describe, expect, it } from 'vitest';
import { emailField, nameField, passwordField } from '../src/modules/users/user.schema.js';

describe('name', () => {
    it.each(['Al', "O'Brien", 'Anne-Marie', 'Dr. Ram', 'José', 'राम बहादुर', 'श्\u200dयाम'])(
        'accepts %s',
        (name) => expect(nameField.safeParse(name).success).toBe(true),
    );

    it.each(['', '   ', 'A', 'Ram123', '@@@@', '<b>x</b>', '\u200b\u200b', '\u3164\u3164', 'a'.repeat(51)])(
        'rejects %j',
        (name) => expect(nameField.safeParse(name).success).toBe(false),
    );
});

describe('email', () => {
    it('is saved without spaces and in small letters', () => {
        expect(emailField.parse('  Ram@Example.COM ')).toBe('ram@example.com');
    });

    it.each(['', 'abc', 'test@gmail', 'ram..b@example.com', `${'a'.repeat(250)}@example.com`])(
        'rejects %j',
        (email) => expect(emailField.safeParse(email).success).toBe(false),
    );
});

describe('password', () => {
    it.each(['password123', 'नेपाली१२', `${'a'.repeat(71)}1`])('accepts %s', (password) => {
        expect(passwordField.safeParse(password).success).toBe(true);
    });

    it.each(['', 'abc1', 'password', '12345678', '        '])('rejects %j', (password) => {
        expect(passwordField.safeParse(password).success).toBe(false);
    });

    it('is limited by bytes, because bcrypt ignores everything after 72 bytes', () => {
        const password = `${'न'.repeat(24)}1`; // 25 characters, 73 bytes

        expect(passwordField.safeParse(password).error?.issues[0]?.message).toBe(
            'Password is too long',
        );
    });
});
