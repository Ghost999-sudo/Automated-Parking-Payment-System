import { DropdownMenu } from '@/components/common/DropdownMenu';
import { IconButton } from '@/components/common/IconButton';
import { Bell } from 'lucide-react';
import { useRef, useState } from 'react';

export function NotificationsMenu() {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  return (
    <div className="relative">
      <IconButton
        ref={buttonRef}
        label="Notifications"
        variant="ghost"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        icon={<Bell className="h-4 w-4" />}
      />

      <DropdownMenu
        open={open}
        onClose={() => setOpen(false)}
        anchorRef={buttonRef}
        label="Notifications"
        className="w-80"
      >
        <div className="border-b border-border px-4 py-3">
          <p className="text-sm font-semibold text-ink-900">Notifications</p>
          <p className="text-xs text-slate-500">System alerts will appear here.</p>
        </div>
        <p className="px-4 py-6 text-center text-sm text-slate-500">No notifications</p>
      </DropdownMenu>
    </div>
  );
}
