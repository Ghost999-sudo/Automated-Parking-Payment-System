import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { Input } from '@/components/common/Input';
import { formatCurrency } from '@/lib/format';
import { AlertCircle, Banknote, Smartphone } from 'lucide-react';
import { useState, type FormEvent } from 'react';

export interface PaymentMethodPickerProps {
  currency: string;
  outstanding: number | null;
  disabled: boolean;
  disabledReason?: string;
  cashPending: boolean;
  mpesaPending: boolean;
  error?: string | null;
  onRecordCash: () => void;
  onInitiateMpesa: (phoneNumber: string) => void;
}

export function PaymentMethodPicker({
  currency,
  outstanding,
  disabled,
  disabledReason,
  cashPending,
  mpesaPending,
  error,
  onRecordCash,
  onInitiateMpesa,
}: PaymentMethodPickerProps) {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const busy = cashPending || mpesaPending;

  const handleMpesa = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!phoneNumber.trim()) {
      setPhoneError('Enter the phone number that will receive the M-Pesa prompt.');
      return;
    }
    setPhoneError(null);
    onInitiateMpesa(phoneNumber.trim());
  };

  return (
    <Card
      title="Payment method"
      description="Amounts and payment outcomes are resolved by the backend, never by this form."
      actions={<Badge tone="neutral">Cash · M-Pesa</Badge>}
    >
      {disabled && disabledReason && (
        <div className="mb-4 flex items-start gap-2 rounded-control bg-warning-50 px-4 py-3 text-sm text-warning-700">
          <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{disabledReason}</p>
        </div>
      )}

      {error && (
        <div className="mb-4 flex items-start gap-2 rounded-control bg-danger-50 px-4 py-3 text-sm text-danger-700">
          <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
          <p role="alert">{error}</p>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-control border border-border p-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-success-50 text-success-700">
              <Banknote aria-hidden="true" className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-ink-900">Cash</h3>
              <p className="text-xs text-slate-500">Staff checkout method</p>
            </div>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            The backend records the remaining balance as a successful cash payment.
          </p>
          <Button
            type="button"
            className="mt-4"
            variant="secondary"
            loading={cashPending}
            disabled={disabled || busy}
            leftIcon={<Banknote aria-hidden="true" className="h-4 w-4" />}
            onClick={onRecordCash}
          >
            Record cash {outstanding !== null ? formatCurrency(outstanding, currency) : ''}
          </Button>
        </div>

        <form
          className="rounded-control border border-border p-4"
          onSubmit={handleMpesa}
          noValidate
        >
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-brand-50 text-brand-700">
              <Smartphone aria-hidden="true" className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-ink-900">M-Pesa</h3>
              <p className="text-xs text-slate-500">Customer STK push</p>
            </div>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            The backend sends the prompt. This payment stays pending until its callback is
            confirmed; initiation is not success.
          </p>
          <Input
            className="mt-4"
            label="Phone number"
            type="tel"
            value={phoneNumber}
            onChange={(event) => {
              setPhoneNumber(event.target.value);
              setPhoneError(null);
            }}
            placeholder="07xxxxxxxx"
            error={phoneError ?? undefined}
            disabled={disabled || busy}
            required
          />
          <Button
            type="submit"
            className="mt-4"
            loading={mpesaPending}
            disabled={disabled || busy}
            leftIcon={<Smartphone aria-hidden="true" className="h-4 w-4" />}
          >
            Send M-Pesa prompt
          </Button>
        </form>
      </div>
    </Card>
  );
}
