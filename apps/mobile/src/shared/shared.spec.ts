import {
  canTransition,
  createBookingSchema,
  createReviewSchema,
  createTripSchema,
  registerSchema,
} from './index';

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

describe('validation schemas', () => {
  it('rejects a trip that ends before it starts', () => {
    const r = createTripSchema.safeParse({
      title: 'North',
      startDate: '2026-10-10',
      endDate: '2026-10-09',
    });
    expect(r.success).toBe(false);
  });
  it('rejects ratings outside 1-5', () => {
    expect(createReviewSchema.safeParse({ rating: 6 }).success).toBe(false);
    expect(createReviewSchema.safeParse({ rating: 5 }).success).toBe(true);
  });
  it('requires a positive guest count and an Ethiopian phone number', () => {
    const base = {
      serviceId: '3f2a9c1e-5b7d-4e8a-9c21-7d4e5f6a8b90',
      startDate: '2026-12-01',
      contactName: 'Sara',
      contactPhone: '+251911234567',
    };
    expect(createBookingSchema.safeParse({ ...base, guestCount: 0 }).success).toBe(false);
    expect(createBookingSchema.safeParse({ ...base, guestCount: 2 }).success).toBe(true);
    expect(
      createBookingSchema.safeParse({ ...base, guestCount: 2, contactPhone: '0911' }).success,
    ).toBe(false);
  });
  it('requires a strong-enough password and accepted terms', () => {
    expect(
      registerSchema.safeParse({
        name: 'A',
        email: 'a@b.co',
        password: 'short',
        acceptedTerms: true,
      }).success,
    ).toBe(false);
    expect(
      registerSchema.safeParse({
        name: 'A',
        email: 'a@b.co',
        password: 'longenough1',
        acceptedTerms: false,
      }).success,
    ).toBe(false);
  });
});
