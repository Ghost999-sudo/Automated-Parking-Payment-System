import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/utils/cn';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: string;
  error?: string;
  leadingIcon?: ReactNode;
  trailingIcon?: ReactNode;
  hideLabel?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    label,
    hint,
    error,
    leadingIcon,
    trailingIcon,
    hideLabel = false,
    className,
    id,
    type = 'text',
    ...props
  },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;
  const describedBy =
    [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ') || undefined;

  return (
    <div className="space-y-1.5">
      <label
        htmlFor={inputId}
        className={cn('block text-sm font-medium text-ink-900', hideLabel && 'sr-only')}
      >
        {label}
      </label>
      <div className="relative">
        {leadingIcon && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400"
          >
            {leadingIcon}
          </span>
        )}
        {trailingIcon && (
          <span className="absolute inset-y-0 right-0 flex items-center pr-2">{trailingIcon}</span>
        )}
        <input
          ref={ref}
          id={inputId}
          type={type}
          className={cn(
            'h-10 w-full rounded-control border border-border bg-surface px-3 text-sm text-ink-900',
            'placeholder:text-slate-500 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20',
            'disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-slate-500',
            leadingIcon ? 'pl-9' : null,
            trailingIcon ? 'pr-11' : null,
            error && 'border-danger-600 focus:border-danger-600 focus:ring-danger-600/20',
            className,
          )}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          {...props}
        />
      </div>
      {hint && (
        <p id={hintId} className="text-xs text-slate-500">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-xs font-medium text-danger-700">
          {error}
        </p>
      )}
    </div>
  );
});
