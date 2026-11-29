import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DashboardSection } from './DashboardSection';

const baseProps = {
  title: 'Revenue',
  loading: false,
  error: null,
  onRetry: vi.fn(),
};

describe('DashboardSection', () => {
  it('renders children when backend data is available', () => {
    render(
      <DashboardSection {...baseProps}>
        <p>Chart from backend</p>
      </DashboardSection>,
    );

    expect(screen.getByText('Chart from backend')).toBeInTheDocument();
  });

  it('renders a busy state while the backend query is loading', () => {
    const { container } = render(
      <DashboardSection {...baseProps} loading>
        <p>Chart from backend</p>
      </DashboardSection>,
    );

    expect(container.querySelector('[aria-busy="true"]')).toBeInTheDocument();
    expect(screen.queryByText('Chart from backend')).not.toBeInTheDocument();
  });

  it('renders an error with a retry action when the backend request fails', () => {
    const onRetry = vi.fn();

    render(
      <DashboardSection {...baseProps} error={new Error('Backend unavailable')} onRetry={onRetry}>
        <p>Chart from backend</p>
      </DashboardSection>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Backend unavailable');
    screen.getByRole('button', { name: /try again/i }).click();
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('renders an explicit empty state when the backend returns no rows', () => {
    render(
      <DashboardSection {...baseProps} empty emptyMessage="No payments recorded yet">
        <p>Chart from backend</p>
      </DashboardSection>,
    );

    expect(screen.getByText('Nothing here yet')).toBeInTheDocument();
    expect(screen.getByText('No payments recorded yet')).toBeInTheDocument();
  });
});
