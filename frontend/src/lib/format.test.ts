import { describe, expect, it } from 'vitest';
import { dateInputToInstant, formatCount, formatCurrency, formatDateTime } from './format';

describe('format helpers', () => {
  it('converts Nairobi date inputs to backend instants', () => {
    expect(dateInputToInstant('2026-11-29')).toBe('2026-11-29T00:00:00+03:00');
    expect(dateInputToInstant('2026-11-29', true)).toBe('2026-11-29T23:59:59+03:00');
  });

  it('ignores invalid date inputs', () => {
    expect(dateInputToInstant('')).toBeUndefined();
    expect(dateInputToInstant('29/11/2026')).toBeUndefined();
  });

  it('formats backend timestamps in Africa/Nairobi', () => {
    expect(formatDateTime('2026-11-29T00:30:00Z')).toContain('03:30');
    expect(formatDateTime(null)).toBe('—');
  });

  it('formats backend money and counts without altering values', () => {
    expect(formatCurrency(1250.5, 'KES')).toContain('1,250.50');
    expect(formatCount(1234)).toBe('1,234');
    expect(formatCount(null)).toBe('—');
  });
});
