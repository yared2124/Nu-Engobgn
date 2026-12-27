import { describe, expect, it } from 'vitest';
import {
  applyAdminBookingDecision,
  evaluatePublishChecklist,
  isBookingOverdue,
  recomputeDestinationRatings,
  toCsv,
} from './adminLogic';
import { buildAdminSeed } from './seed';

describe('adminLogic', () => {
  it('flags missing destination fields in the publish checklist', () => {
    const seed = buildAdminSeed();
    const lalibela = seed.destinations.find((d) => d.slug === 'lalibela-rock-hewn-churches')!;
    const sofOmar = seed.destinations.find((d) => d.slug === 'sof-omar-caves')!;

    expect(evaluatePublishChecklist(lalibela).ready).toBe(true);
    const sofCheck = evaluatePublishChecklist(sofOmar);
    expect(sofCheck.ready).toBe(false);
    expect(sofCheck.items.find((i) => i.key === 'images')?.passed).toBe(false);
    expect(sofCheck.items.find((i) => i.key === 'fees')?.passed).toBe(false);
    expect(sofCheck.items.find((i) => i.key === 'advisory')?.passed).toBe(false);
  });

  it('detects pending bookings past the 24h SLA threshold', () => {
    const seed = buildAdminSeed();
    const reference = new Date('2026-12-01T10:00:00.000Z');
    const overdue = seed.bookings.find((b) => b.code === 'BK-2041')!;
    const fresh = seed.bookings.find((b) => b.code === 'BK-2049')!;
    const confirmed = seed.bookings.find((b) => b.code === 'BK-2038')!;

    expect(isBookingOverdue(overdue, reference)).toBe(true);
    expect(isBookingOverdue(fresh, reference)).toBe(false);
    expect(isBookingOverdue(confirmed, reference)).toBe(false);
  });

  it('enforces BOOKING_TRANSITIONS and rejection reason minimum length', () => {
    const seed = buildAdminSeed();
    const pending = seed.bookings.find((b) => b.status === 'PENDING')!;
    const rejected = seed.bookings.find((b) => b.status === 'REJECTED')!;

    expect(() =>
      applyAdminBookingDecision(pending, 'REJECTED', 'Meron Girma', { reason: 'short' }),
    ).toThrow();

    const confirmed = applyAdminBookingDecision(pending, 'CONFIRMED', 'Meron Girma', {
      adminNote: 'Confirmed with lodge desk.',
      shareWithUser: true,
    });
    expect(confirmed.status).toBe('CONFIRMED');
    expect(confirmed.version).toBe(pending.version + 1);
    expect(confirmed.history.at(-1)?.toStatus).toBe('CONFIRMED');

    expect(() => applyAdminBookingDecision(rejected, 'CONFIRMED', 'Meron Girma')).toThrow();
  });

  it('recomputes destination ratings from PUBLISHED reviews only', () => {
    const seed = buildAdminSeed();
    const lalibelaId = 'd1000000-0000-4000-8000-000000000001';
    const withExtra = [
      ...seed.reviews,
      {
        ...seed.reviews[0]!,
        id: 'rev-hidden',
        destinationId: lalibelaId,
        rating: 1,
        status: 'HIDDEN' as const,
      },
    ];
    const updated = recomputeDestinationRatings(seed.destinations, withExtra);
    const lalibela = updated.find((d) => d.id === lalibelaId)!;
    expect(lalibela.reviewCount).toBe(1);
    expect(lalibela.avgRating).toBe(5);
  });

  it('reports missing details for short summary and whitespace-only notes', () => {
    const seed = buildAdminSeed();
    const lalibela = seed.destinations.find((d) => d.slug === 'lalibela-rock-hewn-churches')!;
    const check = evaluatePublishChecklist({
      ...lalibela,
      summary: 'Too short',
      openingHoursNote: '   ',
      entryFeeNote: '\t\n',
      advisoryNote: '  ',
    });

    expect(check.ready).toBe(false);
    expect(check.items.find((i) => i.key === 'name')).toMatchObject({
      passed: false,
      detail: 'Missing name or summary',
    });
    expect(check.items.find((i) => i.key === 'openingHours')).toMatchObject({
      passed: false,
      detail: 'Add opening hours note',
    });
    expect(check.items.find((i) => i.key === 'fees')).toMatchObject({
      passed: false,
      detail: 'Add entry fee note',
    });
    expect(check.items.find((i) => i.key === 'advisory')).toMatchObject({
      passed: false,
      detail: 'Add traveler advisory note',
    });
  });

  it('escapes CSV fields safely', () => {
    const csv = toCsv(['Name', 'Note'], [['Lalibela, "North"', 'Line 1\nLine 2']]);
    expect(csv).toBe('Name,Note\n"Lalibela, ""North""","Line 1\nLine 2"');
  });
});
