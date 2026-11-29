import { Loader2 } from 'lucide-react';

export interface AuthLoadingScreenProps {
  label?: string;
}

export function AuthLoadingScreen({ label = 'Checking your session' }: AuthLoadingScreenProps) {
  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center gap-3 bg-surface-muted px-4 text-center"
      role="status"
      aria-live="polite"
    >
      <Loader2 aria-hidden="true" className="h-6 w-6 animate-spin text-brand-600" />
      <p className="text-sm font-medium text-slate-600">{label}</p>
    </div>
  );
}
