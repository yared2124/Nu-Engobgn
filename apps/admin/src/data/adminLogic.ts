import { canTransition, LIMITS, rejectBookingSchema, type BookingStatus } from '@nu/shared';
import type {
  AdminBooking,
  AdminDestination,
  AdminReview,
  PublishChecklistItem,
} from '@/types/admin';

/** Evaluates all required content-gate fields before publishing a destination. */
export function evaluatePublishChecklist(dest: AdminDestination): {
  items: PublishChecklistItem[];
  ready: boolean;
} {
  const hasNameAndSummary = dest.name.trim().length > 2 && dest.summary.trim().length > 10;
  const hasCoordinates = dest.latitude !== null && dest.longitude !== null;
  const hasOpeningHours = Boolean(dest.openingHoursNote && dest.openingHoursNote.trim().length > 0);
  const hasFees = Boolean(dest.entryFeeNote && dest.entryFeeNote.trim().length > 0);
  const hasAdvisory = Boolean(dest.advisoryNote && dest.advisoryNote.trim().length > 0);

  const items: PublishChecklistItem[] = [
    {
      key: 'name',
      label: 'Name & Summary',
      passed: hasNameAndSummary,
      detail: hasNameAndSummary ? 'Title and summary present' : 'Missing name or summary',
    },
    {
      key: 'coordinates',
      label: 'Coordinates',
      passed: hasCoordinates,
      detail: hasCoordinates
        ? `${dest.latitude!.toFixed(4)}, ${dest.longitude!.toFixed(4)}`
        : 'Latitude/longitude required',
    },
    {
      key: 'images',
      label: '2+ Images',
      passed: dest.images.length >= 2,
      detail: `${dest.images.length} image${dest.images.length === 1 ? '' : 's'} attached`,
    },
    {
      key: 'openingHours',
      label: 'Opening Hours',
      passed: hasOpeningHours,
      detail: hasOpeningHours ? 'Hours documented' : 'Add opening hours note',
    },
    {
      key: 'fees',
      label: 'Fees',
      passed: hasFees,
      detail: hasFees ? 'Entry fee note documented' : 'Add entry fee note',
    },
    {
      key: 'advisory',
      label: 'Advisory Notes',
      passed: hasAdvisory,
      detail: hasAdvisory ? 'Travel advisory present' : 'Add traveler advisory note',
    },
  ];
  return { items, ready: items.every((item) => item.passed) };
}

/** Pending bookings older than the configured SLA threshold (default 24h) trigger SLA alerts. */
export function isBookingOverdue(
  booking: AdminBooking,
  now: Date = new Date(),
  thresholdHours: number = LIMITS.BOOKING_ADMIN_ALERT_HOURS,
): boolean {
  if (booking.status !== 'PENDING') return false;
  const ageHours = (now.getTime() - new Date(booking.createdAt).getTime()) / 3_600_000;
  return ageHours >= thresholdHours;
}

export function bookingAgeHours(booking: AdminBooking, now: Date = new Date()): number {
  return Math.max(0, (now.getTime() - new Date(booking.createdAt).getTime()) / 3_600_000);
}

/** Average time (hours) from submission to admin decision. */
export function computeAvgDecisionHours(bookings: AdminBooking[]): number {
  const decided = bookings.filter((b) => b.decidedAt !== null);
  if (decided.length === 0) return 0;
  const totalHours = decided.reduce((sum, b) => {
    const diff = new Date(b.decidedAt!).getTime() - new Date(b.createdAt).getTime();
    return sum + Math.max(0, diff / 3_600_000);
  }, 0);
  return Number((totalHours / decided.length).toFixed(1));
}

/** Recomputes avgRating and reviewCount on every destination from PUBLISHED reviews only. */
export function recomputeDestinationRatings(
  destinations: AdminDestination[],
  reviews: AdminReview[],
): AdminDestination[] {
  const buckets = new Map<string, number[]>();
  for (const r of reviews) {
    if (r.status !== 'PUBLISHED') continue;
    const list = buckets.get(r.destinationId) ?? [];
    list.push(r.rating);
    buckets.set(r.destinationId, list);
  }
  return destinations.map((d) => {
    const ratings = buckets.get(d.id) ?? [];
    const count = ratings.length;
    const avg = count === 0 ? 0 : Number((ratings.reduce((a, b) => a + b, 0) / count).toFixed(2));
    return { ...d, avgRating: avg, reviewCount: count };
  });
}

/** Validates and applies an admin booking decision using BOOKING_TRANSITIONS from @nu/shared. */
export function applyAdminBookingDecision(
  booking: AdminBooking,
  toStatus: BookingStatus,
  actorName: string,
  options: { reason?: string; shareWithUser?: boolean; adminNote?: string } = {},
  now: Date = new Date(),
): AdminBooking {
  if (!canTransition(booking.status, toStatus, 'ADMIN')) {
    throw new Error(`Invalid admin transition from ${booking.status} to ${toStatus}.`);
  }

  let resolvedReason: string | null = options.reason?.trim() || null;
  let resolvedAdminNote = booking.adminNote;
  let resolvedVisible = booking.adminNoteVisibleToUser;

  if (toStatus === 'REJECTED') {
    const parsed = rejectBookingSchema.parse({
      reason: options.reason ?? '',
      shareWithUser: options.shareWithUser ?? true,
    });
    resolvedReason = parsed.reason;
    resolvedAdminNote = parsed.reason;
    resolvedVisible = parsed.shareWithUser;
  } else if (options.adminNote !== undefined) {
    resolvedAdminNote = options.adminNote.trim() || null;
    resolvedVisible = options.shareWithUser ?? true;
  }

  const timestamp = now.toISOString();
  return {
    ...booking,
    status: toStatus,
    version: booking.version + 1,
    decidedAt: timestamp,
    adminNote: resolvedAdminNote,
    adminNoteVisibleToUser: resolvedVisible,
    history: [
      ...booking.history,
      {
        id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        fromStatus: booking.status,
        toStatus,
        actor: 'ADMIN',
        actorName,
        reason: resolvedReason,
        createdAt: timestamp,
      },
    ],
  };
}

/** Escapes and serializes rows to RFC-4180 CSV. */
export function toCsv(
  headers: string[],
  rows: (string | number | boolean | null | undefined)[][],
): string {
  const escape = (val: string | number | boolean | null | undefined) => {
    const str = val === null || val === undefined ? '' : String(val);
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  return [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
}

export function formatEtb(value: number | null): string {
  if (value === null) return 'On request';
  return `ETB ${value.toLocaleString('en-US')}`;
}
