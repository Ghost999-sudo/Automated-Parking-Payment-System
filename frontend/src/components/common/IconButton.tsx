import { forwardRef, type ReactNode } from 'react';
import { cn } from '@/utils/cn';
import { Button, type ButtonProps } from './Button';

export interface IconButtonProps extends Omit<ButtonProps, 'children' | 'leftIcon' | 'rightIcon'> {
  label: string;
  icon: ReactNode;
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, icon, className, ...props },
  ref,
) {
  return (
    <Button
      ref={ref}
      type="button"
      aria-label={label}
      title={label}
      className={cn('h-9 w-9 px-0', className)}
      {...props}
    >
      {icon}
    </Button>
  );
});
