import { ErrorCode, LIMITS, createBookingSchema } from '@nu/shared';
import { addDays, addMonths, todayEat } from '../../../lib/dates';
import { uuid } from '../../../lib/uuid';
import type { BookingRow, ServiceRow } from '../db';
import { applyTransition } from '../bookingLogic';
import { HttpError, conflict, notFound, unprocessable } from '../errors';
import { notify } from '../util';
import { toBooking, toServiceDetail, toServiceSummary } from '../mappers';
import { created, ok, type Ctx, type Router } from '../router';
import { searchScore } from '../search';
import { pageOf, parse, rateLimit } from '../util';

function publishedService(ctx: Ctx, id: string): ServiceRow {
  const s = ctx.db.services.find((x) => x.id === id && x.status === 'PUBLISHED');
  const p = s && ctx.db.providers.find((x) => x.id === s.providerId && x.status === 'PUBLISHED');
  if (!s || !p) throw notFound('That service is not available.');
  return s;
}

const band = (from: number | null) =>
  from == null ? 'unknown' : from <= 3000 ? 'low' : from <= 12000 ? 'mid' : 'high';

export function serviceRoutes(r: Router) {
  r.get('/services', (ctx) => {
    const q = ctx.query;
    let rows = ctx.db.services.filter(
      (s) =>
        s.status === 'PUBLISHED' &&
        ctx.db.providers.some((p) => p.id === s.providerId && p.status === 'PUBLISHED'),
    );
    if (q.type) rows = rows.filter((s) => s.type === q.type);
    if (q.region)
      rows = rows.filter(
        (s) =>
          ctx.db.providers.find((p) => p.id === s.providerId)!.region.toLowerCase() ===
          q.region!.toLowerCase(),
      );
    if (q.priceBand) rows = rows.filter((s) => band(s.priceFromEtb) === q.priceBand);
    if (q.q?.trim())
      rows = rows.filter(
        (s) =>
          searchScore(
            [
              { text: s.name, weight: 5 },
              { text: s.summary, weight: 1 },
              { text: ctx.db.providers.find((p) => p.id === s.providerId)!.name, weight: 3 },
            ],
            q.q!,
          ) > 0,
      );
    rows.sort((a, b) => a.name.localeCompare(b.name));
    return ok(
      pageOf(
        rows.map((s) => toServiceSummary(ctx.db, s)),
        q,
      ),
    );
  });
  r.get('/services/:id', (ctx) =>
    ok(toServiceDetail(ctx.db, publishedService(ctx, ctx.params.id!))),
  );

  // ---------- Bookings (FR-BKG-*) ----------
  r.post('/bookings', (ctx) => {
    const uid = ctx.userId();
    const key = ctx.header('idempotency-key');
    if (!key)
      throw new HttpError(
        400,
        ErrorCode.IDEMPOTENCY_KEY_REQUIRED,
        'Missing Idempotency-Key header.',
      );
    const replay = ctx.db.bookings.find((b) => b.userId === uid && b.idempotencyKey === key);
    if (replay) return ok(toBooking(replay)); // double tap or retry returns the original (FR-BKG-04)

    const user = ctx.db.users.find((u) => u.id === uid)!;
    if (!user.emailVerifiedAt)
      throw new HttpError(
        403,
        ErrorCode.EMAIL_NOT_VERIFIED,
        'Verify your email to send a booking request.',
      );
    const b = parse(createBookingSchema, ctx.body);
    const svc = publishedService(ctx, b.serviceId);
    const provider = ctx.db.providers.find((p) => p.id === svc.providerId)!;
    const today = todayEat(ctx.now);

    const fieldErr = (field: string, issue: string) =>
      unprocessable(ErrorCode.VALIDATION_FAILED, issue, [{ field, issue }]);
    if (b.startDate < today) throw fieldErr('startDate', 'Start date cannot be in the past.');
    if (b.startDate > addMonths(today, LIMITS.BOOKING_LEAD_MONTHS_MAX))
      throw fieldErr(
        'startDate',
        `Requests can be made up to ${LIMITS.BOOKING_LEAD_MONTHS_MAX} months ahead.`,
      );
    if (svc.type === 'HOTEL' && (!b.endDate || b.endDate <= b.startDate))
      throw fieldErr('endDate', 'Choose a check-out date after check-in.');
    if (b.guestCount > svc.maxGuests)
      throw fieldErr('guestCount', `This service takes up to ${svc.maxGuests} guests.`);
    if (b.tripId && !ctx.db.trips.some((t) => t.id === b.tripId && t.userId === uid))
      throw notFound('We could not find that trip.');

    const s1 = b.startDate;
    const e1 = b.endDate ?? b.startDate;
    const dupe = ctx.db.bookings.some(
      (x) =>
        x.userId === uid &&
        x.serviceId === svc.id &&
        x.status === 'PENDING' &&
        s1 <= (x.endDate ?? x.startDate) &&
        x.startDate <= e1,
    );
    if (dupe)
      throw conflict(
        ErrorCode.BOOKING_DUPLICATE_ACTIVE,
        'You already have a pending request for this service on overlapping dates.',
      );
    rateLimit(ctx, `booking:${uid}`, 10, 24 * 3600_000); // 10 per day (FR-BKG-15)

    const now = ctx.now.toISOString();
    const row: BookingRow = {
      id: uuid(),
      userId: uid,
      serviceId: svc.id,
      tripId: b.tripId ?? null,
      serviceSnapshot: {
        id: svc.id,
        name: svc.name,
        type: svc.type,
        providerName: provider.name,
        priceFromEtb: svc.priceFromEtb,
        priceToEtb: svc.priceToEtb,
      }, // FR-BKG-05
      startDate: b.startDate,
      endDate: b.endDate ?? null,
      guestCount: b.guestCount,
      contactName: b.contactName,
      contactPhone: b.contactPhone,
      userNote: b.userNote || null,
      adminNote: null,
      adminNoteVisibleToUser: false,
      status: 'PENDING',
      idempotencyKey: key,
      version: 1,
      expiresAt: new Date(
        ctx.now.getTime() + LIMITS.BOOKING_PENDING_EXPIRY_DAYS * 86_400_000,
      ).toISOString(),
      createdAt: now,
      history: [{ status: 'PENDING', at: now, reason: null, actor: 'USER' }],
    };
    ctx.db.bookings.unshift(row);
    notify(
      ctx.db,
      uid,
      'BOOKING_STATUS',
      'Request received',
      `Your request for ${svc.name} is pending review. Nothing is reserved yet and no payment is needed.`,
      { bookingId: row.id },
      ctx.now,
    );
    return created(toBooking(row));
  });

  r.get('/bookings/me', (ctx) => {
    const uid = ctx.userId();
    const rows = ctx.db.bookings
      .filter((b) => b.userId === uid && (!ctx.query.status || b.status === ctx.query.status))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return ok(pageOf(rows.map(toBooking), ctx.query));
  });
  r.get('/bookings/:id', (ctx) => {
    const b = ctx.db.bookings.find((x) => x.id === ctx.params.id && x.userId === ctx.userId());
    if (!b) throw notFound('We could not find that booking.');
    return ok(toBooking(b));
  });
  r.post('/bookings/:id/cancel', (ctx) => {
    const b = ctx.db.bookings.find((x) => x.id === ctx.params.id && x.userId === ctx.userId());
    if (!b) throw notFound('We could not find that booking.');
    try {
      applyTransition(ctx.db, b, 'CANCELLED', 'USER', ctx.now);
    } catch {
      throw conflict(
        ErrorCode.BOOKING_INVALID_TRANSITION,
        'This request can no longer be cancelled here. Contact the provider or support.',
      );
    }
    return ok(toBooking(b));
  });
  void addDays;
}
