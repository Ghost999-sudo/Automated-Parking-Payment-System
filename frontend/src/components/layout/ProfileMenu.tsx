import { Badge } from '@/components/common/Badge';
import { DropdownMenu, DropdownMenuItem } from '@/components/common/DropdownMenu';
import { useAuth } from '@/features/auth/authContext';
import { ROLE_LABELS } from '@/lib/auth/roles';
import { ChevronDown, LogOut } from 'lucide-react';
import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import type { ShellUser } from './types';

export interface ProfileMenuProps {
  user: ShellUser;
}

export function ProfileMenu({ user }: ProfileMenuProps) {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const navigate = useNavigate();
  const { logout } = useAuth();
  const initials = user.name
    .split(' ')
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="flex items-center gap-2 rounded-control px-2 py-1.5 text-left transition-colors hover:bg-surface-muted"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ink-900 text-xs font-semibold text-white">
          {initials}
        </span>
        <span className="hidden sm:block">
          <span className="block text-xs font-semibold text-ink-900">{user.name}</span>
          <span className="block text-xs text-slate-500">{ROLE_LABELS[user.role]}</span>
        </span>
        <ChevronDown aria-hidden="true" className="h-4 w-4 text-slate-400" />
      </button>

      <DropdownMenu
        open={open}
        onClose={() => setOpen(false)}
        anchorRef={buttonRef}
        label="Account menu"
      >
        <div className="border-b border-border px-4 py-3">
          <p className="text-sm font-semibold text-ink-900">{user.name}</p>
          <p className="truncate text-xs text-slate-500">{user.email}</p>
          <Badge tone="info" className="mt-2">
            {ROLE_LABELS[user.role]}
          </Badge>
        </div>
        <DropdownMenuItem
          onClick={async () => {
            setOpen(false);
            await logout();
            toast.success('You have been signed out');
            navigate('/login', { replace: true });
          }}
        >
          <LogOut aria-hidden="true" className="h-4 w-4" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenu>
    </div>
  );
}
