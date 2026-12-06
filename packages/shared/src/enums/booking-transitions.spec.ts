import { describe, expect, it } from 'vitest';
import { canTransition } from './booking-transitions';

describe('booking transitions (SRS 7.2)', () => {
  it('lets only admins confirm or reject a pending request', () => {
    expect(canTransition('PENDING', 'CONFIRMED', 'ADMIN')).toBe(true);
    expect(canTransition('PENDING', 'CONFIRMED', 'USER')).toBe(false);
    expect(canTransition('PENDING', 'REJECTED', 'ADMIN')).toBe(true);
  });
  it('lets a user cancel only while pending', () => {
    expect(canTransition('PENDING', 'CANCELLED', 'USER')).toBe(true);
    expect(canTransition('CONFIRMED', 'CANCELLED', 'USER')).toBe(false);
    expect(canTransition('CONFIRMED', 'CANCELLED', 'ADMIN')).toBe(true);
  });
  it('treats terminal states as final', () => {
    for (const s of ['REJECTED', 'CANCELLED', 'EXPIRED', 'COMPLETED'] as const) {
      expect(canTransition(s, 'CONFIRMED', 'ADMIN')).toBe(false);
    }
  });
});
