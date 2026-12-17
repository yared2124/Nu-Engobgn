import { daysBetween, formatDate, formatRange } from '../lib/dates';
import { formatEtb } from '../lib/format';
import type { BookingDto, TripDetail, TripDto, TripItemDto } from '../types/api';

export interface TripBudgetLine {
  bookingId: string;
  serviceName: string;
  providerName: string;
  serviceType: BookingDto['service']['type'];
  status: BookingDto['status'];
  unitLabel: string | null;
  minEtb: number;
  maxEtb: number;
}

export interface TripBudgetEstimate {
  tripDays: number;
  activeBookings: BookingDto[];
  lines: TripBudgetLine[];
  minEtb: number;
  maxEtb: number;
  perDayMinEtb: number;
  perDayMaxEtb: number;
  unpricedCount: number;
}

const EXCLUDED_STATUSES = new Set<BookingDto['status']>(['CANCELLED', 'REJECTED', 'EXPIRED']);

/** Computes estimated ETB totals and per-day average for active bookings linked to a trip. */
export function estimateTripBudget(
  trip: Pick<TripDto, 'id' | 'startDate' | 'endDate'>,
  bookings: BookingDto[],
): TripBudgetEstimate {
  const tripDays = Math.max(1, daysBetween(trip.startDate, trip.endDate) + 1);
  const activeBookings = bookings.filter(
    (b) => b.tripId === trip.id && !EXCLUDED_STATUSES.has(b.status),
  );

  const lines: TripBudgetLine[] = [];
  let minEtb = 0;
  let maxEtb = 0;
  let unpricedCount = 0;

  for (const b of activeBookings) {
    if (b.service.priceFromEtb == null && b.service.priceToEtb == null) {
      unpricedCount += 1;
      continue;
    }
    const baseMin = b.service.priceFromEtb ?? b.service.priceToEtb!;
    const baseMax = b.service.priceToEtb ?? baseMin;

    let multiplier = 1;
    let unitLabel: string | null = null;
    if (b.service.type === 'HOTEL' && b.endDate) {
      const nights = Math.max(1, daysBetween(b.startDate, b.endDate));
      multiplier = nights;
      unitLabel = nights === 1 ? '1 night' : `${nights} nights`;
    } else if (b.service.type === 'TOUR_GUIDE' && b.endDate) {
      const days = Math.max(1, daysBetween(b.startDate, b.endDate) + 1);
      multiplier = days;
      unitLabel = days === 1 ? '1 day' : `${days} days`;
    }

    const lineMin = baseMin * multiplier;
    const lineMax = baseMax * multiplier;
    minEtb += lineMin;
    maxEtb += lineMax;
    lines.push({
      bookingId: b.id,
      serviceName: b.service.name,
      providerName: b.service.providerName,
      serviceType: b.service.type,
      status: b.status,
      unitLabel,
      minEtb: lineMin,
      maxEtb: lineMax,
    });
  }

  return {
    tripDays,
    activeBookings,
    lines,
    minEtb,
    maxEtb,
    perDayMinEtb: Math.round(minEtb / tripDays),
    perDayMaxEtb: Math.round(maxEtb / tripDays),
    unpricedCount,
  };
}

/** Formats an indicative ETB total or single amount cleanly. */
export function formatBudgetRange(minEtb: number, maxEtb: number): string {
  if (minEtb === maxEtb) return formatEtb(minEtb);
  return `${formatEtb(minEtb)} – ${formatEtb(maxEtb)}`;
}

/** Formats a clean, messaging-friendly plain-text itinerary for WhatsApp, Telegram, or email. */
export function formatShareableItinerary(trip: TripDetail, bookings: BookingDto[] = []): string {
  const budget = estimateTripBudget(trip, bookings);
  const out: string[] = [
    trip.title,
    `${formatRange(trip.startDate, trip.endDate)} (${budget.tripDays} ${budget.tripDays === 1 ? 'day' : 'days'})`,
  ];

  if (trip.description) {
    out.push('', trip.description);
  }

  const sorted = [...trip.items].sort(
    (a, b) =>
      (a.visitDate ?? '9999').localeCompare(b.visitDate ?? '9999') ||
      (a.startTime ?? '').localeCompare(b.startTime ?? '') ||
      a.displayOrder - b.displayOrder,
  );

  if (sorted.length === 0) {
    out.push('', 'No stops added yet.');
  } else {
    const groups = new Map<string, TripItemDto[]>();
    for (const it of sorted) {
      const key = it.visitDate ?? 'none';
      groups.set(key, [...(groups.get(key) ?? []), it]);
    }
    for (const [date, items] of groups.entries()) {
      const header =
        date === 'none'
          ? 'Not scheduled yet'
          : `Day ${daysBetween(trip.startDate, date) + 1} · ${formatDate(date)}`;
      out.push('', header);
      for (const it of items) {
        const place = [it.destination.name, it.destination.region].filter(Boolean).join(' (');
        const placeLabel = it.destination.region ? `${place})` : place;
        const times = [it.startTime, it.endTime].filter(Boolean).join(' – ');
        const line = times ? `- ${placeLabel} · ${times}` : `- ${placeLabel}`;
        out.push(line);
        if (it.notes) {
          out.push(`  Note: ${it.notes}`);
        }
      }
    }
  }

  if (budget.activeBookings.length > 0) {
    out.push('', 'Linked Bookings & Estimated Budget');
    for (const b of budget.activeBookings) {
      const line = budget.lines.find((l) => l.bookingId === b.id);
      const priceText = line ? ` · ${formatBudgetRange(line.minEtb, line.maxEtb)}` : '';
      out.push(`- ${b.service.name} [${b.status}]${priceText}`);
    }
    if (budget.minEtb > 0) {
      out.push(`Estimated total: ${formatBudgetRange(budget.minEtb, budget.maxEtb)} (indicative)`);
    }
  }

  out.push('', 'Planned with Nu Engobgn');
  return out.join('\n');
}
