import { describe, expect, it } from 'vitest';
import { maskTicketToken } from './ticketToken';

describe('ticket token masking', () => {
  it('masks a backend bearer token without revealing the middle', () => {
    expect(maskTicketToken('abcdefghijklmnop')).toBe('abcd…mnop');
  });

  it('does not reveal short tokens', () => {
    expect(maskTicketToken('abc')).toBe('••••');
  });
});
