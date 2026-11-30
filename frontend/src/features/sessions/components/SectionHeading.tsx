import type { ReactNode } from 'react';

interface SectionHeadingProps {
  marker: ReactNode;
  children: ReactNode;
}

const markerStyles =
  'flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-sm font-bold text-brand-700 ring-1 ring-brand-100';

export function SectionHeading({ marker, children }: SectionHeadingProps) {
  return (
    <span className="flex items-center gap-3">
      <span aria-hidden="true" className={markerStyles}>
        {marker}
      </span>
      <span>{children}</span>
    </span>
  );
}

interface StepHeadingProps {
  step: number;
  children: ReactNode;
}

export function StepHeading({ step, children }: StepHeadingProps) {
  return (
    <SectionHeading marker={step}>
      <span className="sr-only">Step {step}: </span>
      {children}
    </SectionHeading>
  );
}
