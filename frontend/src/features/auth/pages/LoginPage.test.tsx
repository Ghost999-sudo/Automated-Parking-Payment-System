import { ApiRequestError } from '@/lib/api/client';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../AuthProvider';
import { authService } from '../services/authService';
import type { AuthUser, LoginResult } from '../types';
import { LoginPage } from './LoginPage';

vi.mock('../services/authService', () => ({
  authService: {
    login: vi.fn(),
    getCurrentUser: vi.fn(),
    logout: vi.fn(),
  },
}));

const mockedAuthService = vi.mocked(authService);

const user: AuthUser = {
  userId: 1,
  fullName: 'Admin User',
  email: 'admin@test.local',
  phone: null,
  role: 'ADMIN',
  status: 'ACTIVE',
  createdAt: '2026-11-29T00:00:00Z',
  updatedAt: '2026-11-29T00:00:00Z',
};

const successfulLogin: LoginResult = {
  token: 'jwt-token',
  tokenType: 'Bearer',
  expiresInSeconds: 900,
  user,
};

function renderLogin() {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/dashboard" element={<p>Authenticated home</p>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  window.localStorage.clear();
});

describe('LoginPage', () => {
  it('does not show validation errors or registration links before interaction', () => {
    renderLogin();

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByText('Email address is required')).not.toBeInTheDocument();
    expect(screen.queryByText('Password is required')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /sign up|register|create account/i })).toBeNull();
    expect(mockedAuthService.login).not.toHaveBeenCalled();
  });

  it('validates required fields before calling the API and clears corrected errors', async () => {
    const page = userEvent.setup();
    renderLogin();

    await page.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText('Email address is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(mockedAuthService.login).not.toHaveBeenCalled();

    await page.type(screen.getByLabelText('Email address'), 'admin@test.local');

    expect(screen.queryByText('Email address is required')).not.toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
  });

  it('toggles password visibility', async () => {
    const page = userEvent.setup();
    renderLogin();
    const password = screen.getByPlaceholderText('Enter your password');

    expect(password).toHaveAttribute('type', 'password');

    await page.click(screen.getByRole('button', { name: /show password/i }));

    expect(password).toHaveAttribute('type', 'text');

    await page.click(screen.getByRole('button', { name: /hide password/i }));

    expect(password).toHaveAttribute('type', 'password');
  });

  it('shows backend authentication errors clearly', async () => {
    const page = userEvent.setup();
    mockedAuthService.login.mockRejectedValue(
      new ApiRequestError('Invalid email or password', {
        status: 401,
        errorCode: 'INVALID_CREDENTIALS',
      }),
    );
    renderLogin();

    await page.type(screen.getByLabelText('Email address'), 'admin@test.local');
    await page.type(screen.getByLabelText('Password'), 'wrong-password');
    await page.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password.');
  });

  it('shows a clear message for a network failure', async () => {
    mockedAuthService.login.mockRejectedValue(new Error('Network down'));
    renderLogin();

    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'admin@test.local' },
    });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'some-password' } });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Unable to sign in right now. Please try again.',
      );
    });
    expect(screen.queryByText(/Network down/)).not.toBeInTheDocument();
  });

  it('prevents duplicate submissions while a login request is in progress', async () => {
    let resolveLogin!: (result: LoginResult) => void;
    mockedAuthService.login.mockImplementation(
      () =>
        new Promise<LoginResult>((resolve) => {
          resolveLogin = resolve;
        }),
    );
    renderLogin();

    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'admin@test.local' },
    });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'correct-password' } });

    const submit = screen.getByRole('button', { name: /sign in/i });
    fireEvent.click(submit);

    await waitFor(() => expect(mockedAuthService.login).toHaveBeenCalledTimes(1));
    expect(submit).toBeDisabled();
    expect(submit).toHaveAttribute('aria-busy', 'true');

    fireEvent.click(submit);

    expect(mockedAuthService.login).toHaveBeenCalledTimes(1);

    resolveLogin(successfulLogin);

    expect(await screen.findByText('Authenticated home')).toBeInTheDocument();
  });

  it('redirects to the landing page after successful authentication', async () => {
    const page = userEvent.setup();
    mockedAuthService.login.mockResolvedValue(successfulLogin);
    renderLogin();

    await page.type(screen.getByLabelText('Email address'), 'admin@test.local');
    await page.type(screen.getByLabelText('Password'), 'correct-password');
    await page.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText('Authenticated home')).toBeInTheDocument();
  });
});
