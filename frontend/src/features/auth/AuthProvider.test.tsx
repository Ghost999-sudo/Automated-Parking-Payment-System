import { readAuthToken, writeAuthToken } from '@/lib/auth/storage';
import { ApiRequestError } from '@/lib/api/client';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from './AuthProvider';
import { useAuth } from './authContext';
import { authService } from './services/authService';
import type { AuthUser } from './types';

vi.mock('./services/authService', () => ({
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

function AuthProbe() {
  const { status, user: currentUser, login, logout } = useAuth();

  return (
    <div>
      <p data-testid="status">{status}</p>
      <p data-testid="email">{currentUser?.email ?? 'none'}</p>
      <button
        type="button"
        onClick={() => {
          void login({ email: 'admin@test.local', password: 'secret' });
        }}
      >
        Log in
      </button>
      <button
        type="button"
        onClick={() => {
          void logout();
        }}
      >
        Log out
      </button>
    </div>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  window.localStorage.clear();
});

describe('AuthProvider', () => {
  it('restores the session from a stored token using /auth/me', async () => {
    writeAuthToken('stored-token');
    mockedAuthService.getCurrentUser.mockResolvedValue(user);

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('status')).toHaveTextContent('authenticated');
    });
    expect(screen.getByTestId('email')).toHaveTextContent('admin@test.local');
    expect(mockedAuthService.getCurrentUser).toHaveBeenCalledOnce();
  });

  it('clears an invalid stored token', async () => {
    writeAuthToken('bad-token');
    mockedAuthService.getCurrentUser.mockRejectedValue(
      new ApiRequestError('Authentication is required', {
        status: 401,
        errorCode: 'UNAUTHORIZED',
      }),
    );

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('status')).toHaveTextContent('unauthenticated');
    });
    expect(readAuthToken()).toBeNull();
  });

  it('stores the login token and clears it on logout', async () => {
    const pageUser = userEvent.setup();
    mockedAuthService.login.mockResolvedValue({
      token: 'new-token',
      tokenType: 'Bearer',
      expiresInSeconds: 900,
      user,
    });
    mockedAuthService.logout.mockResolvedValue();

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    );

    await pageUser.click(screen.getByRole('button', { name: 'Log in' }));
    await waitFor(() => {
      expect(screen.getByTestId('status')).toHaveTextContent('authenticated');
    });
    expect(readAuthToken()).toBe('new-token');

    await pageUser.click(screen.getByRole('button', { name: 'Log out' }));
    await waitFor(() => {
      expect(screen.getByTestId('status')).toHaveTextContent('unauthenticated');
    });
    expect(mockedAuthService.logout).toHaveBeenCalledOnce();
    expect(readAuthToken()).toBeNull();
  });
});
