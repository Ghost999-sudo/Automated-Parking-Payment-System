import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Modal } from './Modal';

function view(open: boolean, onClose: () => void) {
  return (
    <>
      <button type="button">Open</button>
      <Modal open={open} onClose={onClose} title="Example dialog">
        <p>Dialog content</p>
      </Modal>
    </>
  );
}

describe('Modal', () => {
  it('closes with Escape and restores focus to the trigger', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    const renderView = render(view(false, onClose));
    const trigger = screen.getByRole('button', { name: 'Open' });
    trigger.focus();

    renderView.rerender(view(true, onClose));
    const dialog = screen.getByRole('dialog', { name: 'Example dialog' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByText('Dialog content')).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();

    renderView.rerender(view(false, onClose));
    expect(trigger).toHaveFocus();
  });
});
