import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AuthenticatedLayout } from './AuthenticatedLayout';

vi.mock('@/features/auth/authContext', () => ({
  useAuth: () => ({
    user: {
      id: 1,
      fullName: 'Admin Preview',
      email: 'admin@example.local',
      role: 'ADMIN',
    },
    logout: vi.fn(),
  }),
}));

describe('AuthenticatedLayout', () => {
  it('derives breadcrumbs from the parent navigation route', () => {
    render(
      <MemoryRouter initialEntries={['/payments/42']}>
        <AuthenticatedLayout />
      </MemoryRouter>,
    );

    const navigation = screen.getByRole('navigation', { name: 'Breadcrumb' });
    expect(within(navigation).getByRole('link', { name: 'Home' })).toHaveAttribute(
      'href',
      '/dashboard',
    );
    expect(within(navigation).getByText('Payments')).toHaveAttribute('aria-current', 'page');
  });
});
