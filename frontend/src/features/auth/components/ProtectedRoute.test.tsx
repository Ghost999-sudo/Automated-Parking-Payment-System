import { writeAuthToken } from '@/lib/auth/storage';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../AuthProvider';
import { authService } from '../services/authService';
import type { AuthUser } from '../types';
import { ProtectedRoute } from './ProtectedRoute';

vi.mock('../services/authService', () => ({
  authService: {
    login: vi.fn(),
    getCurrentUser: vi.fn(),
    logout: vi.fn(),
  },
}));

const mockedAuthService = vi.mocked(authService);

function makeUser(role: AuthUser['role']): AuthUser {
  return {
    userId: 1,
    fullName: 'Test User',
    email: 'user@test.local',
    phone: null,
    role,
    status: 'ACTIVE',
    createdAt: '2026-11-29T00:00:00Z',
    updatedAt: '2026-11-29T00:00:00Z',
  };
}

function renderProtectedRoute() {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/restricted']}>
        <Routes>
          <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
            <Route path="/restricted" element={<p>Restricted content</p>} />
          </Route>
          <Route path="/my-dashboard" element={<p>Landing page</p>} />
          <Route path="/dashboard" element={<p>Landing page</p>} />
          <Route path="/login" element={<p>Login page</p>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  window.localStorage.clear();
});

describe('ProtectedRoute', () => {
  it('redirects unauthenticated users to login', async () => {
    renderProtectedRoute();

    expect(await screen.findByText('Login page')).toBeInTheDocument();
    expect(screen.queryByText('Restricted content')).not.toBeInTheDocument();
  });

  it('allows an authenticated user with the permitted role', async () => {
    writeAuthToken('jwt-token');
    mockedAuthService.getCurrentUser.mockResolvedValue(makeUser('ADMIN'));

    renderProtectedRoute();

    expect(await screen.findByText('Restricted content')).toBeInTheDocument();
  });

  it('redirects a user without the permitted role to the landing page', async () => {
    writeAuthToken('jwt-token');
    mockedAuthService.getCurrentUser.mockResolvedValue(makeUser('OWNER'));

    renderProtectedRoute();

    expect(await screen.findByText('Landing page')).toBeInTheDocument();
    expect(screen.queryByText('Restricted content')).not.toBeInTheDocument();
  });
});
