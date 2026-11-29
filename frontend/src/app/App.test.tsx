import { AuthProvider } from '@/features/auth/AuthProvider';
import { authService } from '@/features/auth/services/authService';
import type { AuthUser } from '@/features/auth/types';
import { writeAuthToken } from '@/lib/auth/storage';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';

vi.mock('@/features/auth/services/authService', () => ({
  authService: {
    login: vi.fn(),
    getCurrentUser: vi.fn(),
    logout: vi.fn(),
  },
}));

const mockedAuthService = vi.mocked(authService);

const adminUser: AuthUser = {
  userId: 1,
  fullName: 'Admin User',
  email: 'admin@test.local',
  phone: null,
  role: 'ADMIN',
  status: 'ACTIVE',
  createdAt: '2026-11-29T00:00:00Z',
  updatedAt: '2026-11-29T00:00:00Z',
};

function renderAt(path: string) {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </AuthProvider>,
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  window.localStorage.clear();
});

describe('App', () => {
  it('redirects unauthenticated users from the root route to login', async () => {
    renderAt('/');

    expect(await screen.findByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: /automated parking system/i }),
    ).not.toBeInTheDocument();
  });

  it('renders the foundation page for an authenticated user', async () => {
    writeAuthToken('jwt-token');
    mockedAuthService.getCurrentUser.mockResolvedValue(adminUser);

    renderAt('/');

    expect(
      await screen.findByRole('heading', { name: /automated parking system/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Primary' })).toBeInTheDocument();
  });

  it('redirects an authenticated user away from the login page', async () => {
    writeAuthToken('jwt-token');
    mockedAuthService.getCurrentUser.mockResolvedValue(adminUser);

    renderAt('/login');

    expect(
      await screen.findByRole('heading', { name: /automated parking system/i }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /welcome back/i })).not.toBeInTheDocument();
  });

  it('renders the not-found page for an unknown route', () => {
    renderAt('/does-not-exist');

    expect(screen.getByRole('heading', { name: /page not found/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /return home/i })).toHaveAttribute('href', '/');
  });
});
