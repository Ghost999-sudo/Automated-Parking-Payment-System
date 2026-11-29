const DATE_TIME_FORMAT = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Africa/Nairobi',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

const currencyFormatters = new Map<string, Intl.NumberFormat>();

function getCurrencyFormatter(currency: string): Intl.NumberFormat {
  let formatter = currencyFormatters.get(currency);

  if (!formatter) {
    formatter = new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency,
      currencyDisplay: 'code',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    currencyFormatters.set(currency, formatter);
  }

  return formatter;
}

export function formatCurrency(value: number | null | undefined, currency = 'KES'): string {
  if (value == null || !Number.isFinite(value)) return '—';
  return getCurrencyFormatter(currency).format(value);
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';

  return DATE_TIME_FORMAT.format(date);
}

export function formatCount(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—';
  return new Intl.NumberFormat('en-GB').format(value);
}

/**
 * Backend `from`/`to` filters accept ISO instants. Nairobi is fixed at UTC+3,
 * so a date-only input can be converted without locale-dependent guessing.
 */
export function dateInputToInstant(value: string, endOfDay = false): string | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;

  const time = endOfDay ? '23:59:59' : '00:00:00';
  return `${value}T${time}+03:00`;
}
