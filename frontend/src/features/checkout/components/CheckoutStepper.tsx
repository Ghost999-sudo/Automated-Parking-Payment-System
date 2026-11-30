import { cn } from '@/utils/cn';
import { CheckCircle2 } from 'lucide-react';
import type { CheckoutStep } from '../types';

export interface CheckoutStepperProps {
  active: CheckoutStep;
  completed: Record<CheckoutStep, boolean>;
}

const steps: ReadonlyArray<{ key: CheckoutStep; label: string; hint: string }> = [
  { key: 'lookup', label: 'Find session', hint: 'Ticket or session ID' },
  { key: 'quote', label: 'Create quote', hint: 'Backend-calculated fee' },
  { key: 'payment', label: 'Pay', hint: 'Cash or M-Pesa' },
  { key: 'complete', label: 'Complete', hint: 'Close the session' },
];

export function CheckoutStepper({ active, completed }: CheckoutStepperProps) {
  return (
    <nav
      aria-label="Checkout progress"
      className="rounded-card border border-border bg-surface px-5 py-4 shadow-card"
    >
      <ol className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {steps.map((step, index) => {
          const isComplete = completed[step.key];
          const isCurrent = !isComplete && active === step.key;

          return (
            <li
              key={step.key}
              aria-current={isCurrent ? 'step' : undefined}
              className="flex items-start gap-3"
            >
              <span
                aria-hidden="true"
                className={cn(
                  'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold',
                  isComplete
                    ? 'bg-brand-600 text-white'
                    : isCurrent
                      ? 'bg-brand-50 text-brand-700 ring-1 ring-brand-200'
                      : 'bg-surface-muted text-slate-500',
                )}
              >
                {isComplete ? <CheckCircle2 className="h-4 w-4" /> : index + 1}
              </span>
              <span className="min-w-0 pt-0.5">
                <span
                  className={cn(
                    'block text-sm font-semibold',
                    isComplete || isCurrent ? 'text-ink-900' : 'text-slate-500',
                  )}
                >
                  {step.label}
                </span>
                <span className="mt-0.5 block text-xs text-slate-500">{step.hint}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
