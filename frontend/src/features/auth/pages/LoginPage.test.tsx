import { ApiRequestError } from '@/lib/api/client';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../AuthProvider';
import { authService } from '../services/authService';
import type { AuthUser } from '../types';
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
  it('validates required fields before calling the API', async () => {
    const page = userEvent.setup();
    renderLogin();

    await page.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText('Email address is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(mockedAuthService.login).not.toHaveBeenCalled();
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

    await page.type(screen.getByLabelText(/email address/i), 'admin@test.local');
    await page.type(screen.getByLabelText(/password/i), 'wrong-password');
    await page.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password.');
  });

  it('redirects to the landing page after successful authentication', async () => {
    const page = userEvent.setup();
    mockedAuthService.login.mockResolvedValue({
      token: 'jwt-token',
      tokenType: 'Bearer',
      expiresInSeconds: 900,
      user,
    });
    renderLogin();

    await page.type(screen.getByLabelText(/email address/i), 'admin@test.local');
    await page.type(screen.getByLabelText(/password/i), 'correct-password');
    await page.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText('Authenticated home')).toBeInTheDocument();
  });
});
