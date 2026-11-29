import { describe, expect, it } from 'vitest';
import {
  createIdempotencyKey,
  isPaymentConfirmed,
  isTerminalPaymentStatus,
  paymentStatusMessage,
} from './paymentStatus';

describe('payment status helpers', () => {
  it('only treats SUCCESS as confirmed', () => {
    expect(isPaymentConfirmed('SUCCESS')).toBe(true);
    expect(isPaymentConfirmed('PENDING')).toBe(false);
    expect(isPaymentConfirmed('INITIATED')).toBe(false);
    expect(isPaymentConfirmed('FAILED')).toBe(false);
    expect(isPaymentConfirmed('REVERSED')).toBe(false);
  });

  it('stops polling only for terminal backend states', () => {
    expect(isTerminalPaymentStatus('PENDING')).toBe(false);
    expect(isTerminalPaymentStatus('INITIATED')).toBe(false);
    expect(isTerminalPaymentStatus('SUCCESS')).toBe(true);
    expect(isTerminalPaymentStatus('FAILED')).toBe(true);
    expect(isTerminalPaymentStatus('REVERSED')).toBe(true);
  });

  it('keeps pending language explicit', () => {
    expect(paymentStatusMessage('PENDING')).toMatch(/not treat/i);
  });

  it('creates a short, allowed idempotency key', () => {
    const key = createIdempotencyKey(42);

    expect(key).toMatch(/^checkout-42-[A-Za-z0-9._-]+$/);
    expect(key.length).toBeLessThanOrEqual(96);
  });
});
