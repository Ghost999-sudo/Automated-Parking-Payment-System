import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { Input } from '@/components/common/Input';
import { formatCurrency } from '@/lib/format';
import { Banknote, Smartphone } from 'lucide-react';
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
      description="Only methods permitted for staff checkout are shown. Amounts are resolved by the backend."
    >
      {disabled && disabledReason && (
        <p className="mb-4 rounded-control bg-warning-50 px-4 py-3 text-sm text-warning-700">
          {disabledReason}
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="mb-4 rounded-control bg-danger-50 px-4 py-3 text-sm text-danger-700"
        >
          {error}
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-control border border-border p-4">
          <div className="flex items-center gap-2">
            <Banknote aria-hidden="true" className="h-5 w-5 text-success-600" />
            <h3 className="text-sm font-semibold text-ink-900">Cash</h3>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Staff-only. The backend records the remaining balance as a successful cash payment.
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
          <div className="flex items-center gap-2">
            <Smartphone aria-hidden="true" className="h-5 w-5 text-brand-600" />
            <h3 className="text-sm font-semibold text-ink-900">M-Pesa</h3>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            An STK push is sent by the backend. The payment remains pending until its callback is
            confirmed.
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

      <p className="mt-4 text-xs text-slate-500">
        Wallet payment is owner-only in the backend and is not available in staff checkout.
      </p>
    </Card>
  );
}
