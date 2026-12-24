import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, expect, it, vi } from 'vitest';
import { ApiError } from '../../lib/api';
import { RegisterPage } from './RegisterPage';
import { AuthContext } from './auth-context';

afterEach(cleanup);

function openPage(register = vi.fn()) {
    const auth = { user: null, register, login: vi.fn(), logout: vi.fn(), setUser: vi.fn() };
    render(
        <AuthContext value={auth}>
            <MemoryRouter>
                <RegisterPage />
            </MemoryRouter>
        </AuthContext>,
    );
    return register;
}

async function fillAndSubmit(name: string, email: string, password: string) {
    const user = userEvent.setup();
    if (name) await user.type(screen.getByLabelText('Name'), name);
    if (email) await user.type(screen.getByLabelText('Email'), email);
    if (password) await user.type(screen.getByLabelText('Password'), password);
    await user.click(screen.getByRole('button', { name: 'Create account' }));
}

it('shows an error under each empty field and sends nothing', async () => {
    const register = openPage();
    await fillAndSubmit('', '', '');

    expect(await screen.findByText('Name is required')).toBeTruthy();
    expect(screen.getByText('Email is required')).toBeTruthy();
    expect(screen.getByText('Password is required')).toBeTruthy();
    expect(register).not.toHaveBeenCalled();
});

it('sends correct values', async () => {
    const register = openPage();
    await fillAndSubmit(' Asha ', 'asha@example.com', 'password123');

    expect(register).toHaveBeenCalledWith({
        name: 'Asha',
        email: 'asha@example.com',
        password: 'password123',
    });
});

it('shows a server error under the right field', async () => {
    const message = 'Email is already registered';
    openPage(vi.fn().mockRejectedValue(new ApiError(409, message, [{ field: 'email', message }])));
    await fillAndSubmit('Asha', 'asha@example.com', 'password123');

    await screen.findByText(message);
    expect(screen.getByLabelText('Email').getAttribute('aria-invalid')).toBe('true');
});

it('can show and hide the password', async () => {
    openPage();
    const password = screen.getByLabelText('Password');

    await userEvent.click(screen.getByRole('button', { name: 'Show password' }));
    expect(password.getAttribute('type')).toBe('text');
    await userEvent.click(screen.getByRole('button', { name: 'Hide password' }));
    expect(password.getAttribute('type')).toBe('password');
});
