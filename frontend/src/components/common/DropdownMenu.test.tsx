import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef, useState } from 'react';
import { describe, expect, it } from 'vitest';
import { DropdownMenu, DropdownMenuItem } from './DropdownMenu';

function MenuHarness() {
  const [open, setOpen] = useState(false);
  const anchorRef = useRef<HTMLButtonElement>(null);

  return (
    <div>
      <button ref={anchorRef} type="button" onClick={() => setOpen(true)}>
        Open menu
      </button>
      <DropdownMenu
        open={open}
        onClose={() => setOpen(false)}
        anchorRef={anchorRef}
        label="Account menu"
      >
        <DropdownMenuItem onClick={() => setOpen(false)}>First action</DropdownMenuItem>
        <DropdownMenuItem onClick={() => setOpen(false)}>Second action</DropdownMenuItem>
      </DropdownMenu>
    </div>
  );
}

describe('DropdownMenu', () => {
  it('moves focus into the menu and supports arrow-key navigation', async () => {
    const user = userEvent.setup();
    render(<MenuHarness />);

    await user.click(screen.getByRole('button', { name: 'Open menu' }));
    const first = screen.getByRole('menuitem', { name: 'First action' });
    const second = screen.getByRole('menuitem', { name: 'Second action' });

    expect(first).toHaveFocus();

    await user.keyboard('{ArrowDown}');
    expect(second).toHaveFocus();

    await user.keyboard('{ArrowUp}');
    expect(first).toHaveFocus();

    await user.keyboard('{End}');
    expect(second).toHaveFocus();
  });
});
