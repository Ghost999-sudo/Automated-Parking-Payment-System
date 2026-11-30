import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthProvider } from '@/features/auth/AuthProvider';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AppShell } from './AppShell';
import type { ShellUser } from './types';

const admin: ShellUser = {
  name: 'Admin Preview',
  email: 'admin@example.local',
  role: 'ADMIN',
};

const owner: ShellUser = {
  name: 'Owner Preview',
  email: 'owner@example.local',
  role: 'OWNER',
};

const attendant: ShellUser = {
  name: 'Attendant Preview',
  email: 'attendant@example.local',
  role: 'ATTENDANT',
};

function renderShell(user: ShellUser) {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/']}>
        <AppShell user={user} title="Test page">
          <p>Page content</p>
        </AppShell>
      </MemoryRouter>
    </AuthProvider>,
  );
}

describe('AppShell', () => {
  it('renders role-aware primary navigation', () => {
    renderShell(admin);

    const navigation = screen.getByRole('navigation', { name: 'Primary' });
    expect(within(navigation).getByRole('link', { name: /dashboard/i })).toBeInTheDocument();
    expect(within(navigation).getByText('Users')).toBeInTheDocument();
    expect(within(navigation).queryByText('My Wallet')).not.toBeInTheDocument();
    expect(within(navigation).getByRole('link', { name: 'Users' })).toHaveAttribute(
      'href',
      '/users',
    );
    expect(screen.queryByRole('button', { name: 'Notifications' })).not.toBeInTheDocument();
  });

  it('does not render placeholder or disabled navigation entries', () => {
    renderShell(admin);

    const navigation = screen.getByRole('navigation', { name: 'Primary' });
    const links = within(navigation).getAllByRole('link');

    expect(links.length).toBeGreaterThan(0);
    for (const link of links) {
      expect(link).toHaveAttribute('href');
      expect(link.getAttribute('href')).not.toBe('#');
    }
    expect(within(navigation).queryByRole('link', { name: /pricing/i })).not.toBeInTheDocument();
    expect(within(navigation).queryByText(/phase \d/i)).not.toBeInTheDocument();
    expect(within(navigation).queryByText('Soon')).not.toBeInTheDocument();
    expect(navigation.querySelector('[aria-disabled="true"]')).toBeNull();
  });

  it('shows owner-specific navigation', () => {
    renderShell(owner);

    const navigation = screen.getByRole('navigation', { name: 'Primary' });
    expect(within(navigation).getByRole('link', { name: /my dashboard/i })).toBeInTheDocument();
    expect(within(navigation).getByText('My Wallet')).toBeInTheDocument();
    expect(within(navigation).queryByText('Users')).not.toBeInTheDocument();
    expect(within(navigation).queryByText('Tickets')).not.toBeInTheDocument();
  });

  it('shows attendant operations navigation without admin management links', () => {
    renderShell(attendant);

    const navigation = screen.getByRole('navigation', { name: 'Primary' });
    expect(within(navigation).getByRole('link', { name: 'Checkout' })).toBeInTheDocument();
    expect(within(navigation).getByRole('link', { name: 'Tickets' })).toBeInTheDocument();
    expect(within(navigation).queryByText('Users')).not.toBeInTheDocument();
  });

  it('opens the mobile navigation drawer', async () => {
    const user = userEvent.setup();
    renderShell(admin);

    await user.click(screen.getByRole('button', { name: 'Open navigation' }));

    const drawer = await screen.findByRole('dialog', { name: 'Navigation' });
    expect(within(drawer).getByRole('navigation', { name: 'Primary' })).toBeInTheDocument();
  });
});
