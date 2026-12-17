import { ErrorCode, LIMITS, createTripItemSchema, createTripSchema, dateOnly } from '@nu/shared';
import { z } from 'zod';
import { uuid } from '../../../lib/uuid';
import type { TripRow } from '../db';
import { HttpError, conflict, invalid, notFound, unprocessable } from '../errors';
import { toTrip, toTripDetail, toTripItem } from '../mappers';
import { created, noContent, ok, type Ctx, type Router } from '../router';
import { pageOf, parse } from '../util';

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:mm');

/** Ownership rule: another user's trip looks exactly like a missing one (404), never 403 (SRS FR-TRIP-02). */
function ownTrip(ctx: Ctx): TripRow {
  const uid = ctx.userId();
  const t = ctx.db.trips.find((x) => x.id === ctx.params.id && x.userId === uid);
  if (!t) throw notFound('We could not find that trip.');
  return t;
}

export function tripRoutes(r: Router) {
  r.get('/trips', (ctx) => {
    const uid = ctx.userId();
    const rows = ctx.db.trips
      .filter((t) => t.userId === uid)
      .sort((a, b) => a.startDate.localeCompare(b.startDate));
    return ok(
      pageOf(
        rows.map((t) => toTrip(ctx.db, t)),
        ctx.query,
      ),
    );
  });

  r.post('/trips', (ctx) => {
    const uid = ctx.userId();
    const b = parse(createTripSchema, ctx.body);
    if (ctx.db.trips.filter((t) => t.userId === uid).length >= LIMITS.TRIPS_PER_USER) {
      throw unprocessable(
        ErrorCode.TRIP_LIMIT_REACHED,
        `You can have up to ${LIMITS.TRIPS_PER_USER} trips. Delete one to add another.`,
      );
    }
    const now = ctx.now.toISOString();
    const t: TripRow = {
      id: uuid(),
      userId: uid,
      title: b.title,
      description: b.description ?? null,
      startDate: b.startDate,
      endDate: b.endDate,
      status: 'PLANNED',
      createdAt: now,
      updatedAt: now,
    };
    ctx.db.trips.push(t);
    return created(toTripDetail(ctx.db, t, uid));
  });

  r.get('/trips/:id', (ctx) => ok(toTripDetail(ctx.db, ownTrip(ctx), ctx.userId())));

  r.patch('/trips/:id', (ctx) => {
    const t = ownTrip(ctx);
    const b = parse(
      z.object({
        title: z.string().trim().min(1).max(LIMITS.TRIP_TITLE_MAX).optional(),
        description: z.string().trim().max(LIMITS.TRIP_DESCRIPTION_MAX).nullable().optional(),
        startDate: dateOnly.optional(),
        endDate: dateOnly.optional(),
        status: z.enum(['PLANNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']).optional(),
      }),
      ctx.body,
    );
    const start = b.startDate ?? t.startDate;
    const end = b.endDate ?? t.endDate;
    if (end < start)
      throw invalid('End date cannot be before start date.', [
        { field: 'endDate', issue: 'End date cannot be before start date' },
      ]);
    // Shortening a trip never deletes items; items outside the range are flagged outOfRange (FR-TRIP-04).
    Object.assign(t, {
      ...(b.title !== undefined && { title: b.title }),
      ...(b.description !== undefined && { description: b.description || null }),
      startDate: start,
      endDate: end,
      ...(b.status && { status: b.status }),
      updatedAt: ctx.now.toISOString(),
    });
    return ok(toTripDetail(ctx.db, t, ctx.userId()));
  });

  r.delete('/trips/:id', (ctx) => {
    const t = ownTrip(ctx);
    ctx.db.tripItems = ctx.db.tripItems.filter((i) => i.tripId !== t.id);
    ctx.db.trips = ctx.db.trips.filter((x) => x.id !== t.id);
    for (const bk of ctx.db.bookings) if (bk.tripId === t.id) bk.tripId = null; // booking keeps its own status
    return noContent();
  });

  // ---------- Items ----------
  r.post('/trips/:id/items', (ctx) => {
    const t = ownTrip(ctx);
    const b = parse(createTripItemSchema, ctx.body);
    const items = ctx.db.tripItems.filter((i) => i.tripId === t.id);
    if (items.length >= LIMITS.ITEMS_PER_TRIP)
      throw unprocessable(
        ErrorCode.TRIP_LIMIT_REACHED,
        `A trip can hold up to ${LIMITS.ITEMS_PER_TRIP} places.`,
      );
    const d = ctx.db.destinations.find((x) => x.id === b.destinationId && x.status === 'PUBLISHED');
    if (!d) throw notFound('That destination is not available.');
    if (b.visitDate && (b.visitDate < t.startDate || b.visitDate > t.endDate)) {
      throw unprocessable(
        ErrorCode.TRIP_ITEM_OUT_OF_RANGE,
        'The visit date must fall within your trip dates.',
        [{ field: 'visitDate', issue: 'Outside trip dates' }],
      );
    }
    const row = {
      id: uuid(),
      tripId: t.id,
      destinationId: d.id,
      visitDate: b.visitDate ?? null,
      startTime: b.startTime ?? null,
      endTime: b.endTime ?? null,
      notes: b.notes || null,
      displayOrder: items.reduce((m, i) => Math.max(m, i.displayOrder), 0) + 1,
    };
    ctx.db.tripItems.push(row);
    t.updatedAt = ctx.now.toISOString();
    return created(toTripItem(ctx.db, row, t, ctx.userId())); // adding a place never creates a booking (FR-TRIP-09)
  });

  r.put('/trips/:id/items/order', (ctx) => {
    const t = ownTrip(ctx);
    const { itemIds } = parse(z.object({ itemIds: z.array(z.string()) }), ctx.body);
    const items = ctx.db.tripItems.filter((i) => i.tripId === t.id);
    const same =
      itemIds.length === items.length &&
      new Set(itemIds).size === items.length &&
      items.every((i) => itemIds.includes(i.id));
    if (!same)
      throw invalid('Send every item of this trip exactly once.', [
        { field: 'itemIds', issue: 'Must list all items once' },
      ]);
    itemIds.forEach((id, idx) => (items.find((i) => i.id === id)!.displayOrder = idx + 1));
    return ok(toTripDetail(ctx.db, t, ctx.userId()));
  });

  r.patch('/trips/:id/items/:itemId', (ctx) => {
    const t = ownTrip(ctx);
    const item = ctx.db.tripItems.find((i) => i.id === ctx.params.itemId && i.tripId === t.id);
    if (!item) throw notFound('We could not find that item.');
    const b = parse(
      z
        .object({
          visitDate: dateOnly.nullable().optional(),
          startTime: time.nullable().optional(),
          endTime: time.nullable().optional(),
          notes: z.string().trim().max(LIMITS.TRIP_NOTES_MAX).nullable().optional(),
        })
        .refine((v) => !v.startTime || !v.endTime || v.startTime < v.endTime, {
          path: ['endTime'],
          message: 'End time must be after start time',
        }),
      ctx.body,
    );
    const visitDate = b.visitDate !== undefined ? b.visitDate : item.visitDate;
    const startTime = b.startTime !== undefined ? b.startTime : item.startTime;
    const endTime = b.endTime !== undefined ? b.endTime : item.endTime;
    if (startTime && endTime && startTime >= endTime)
      throw invalid('End time must be after start time.', [
        { field: 'endTime', issue: 'End time must be after start time' },
      ]);
    if (b.visitDate && (b.visitDate < t.startDate || b.visitDate > t.endDate)) {
      throw unprocessable(
        ErrorCode.TRIP_ITEM_OUT_OF_RANGE,
        'The visit date must fall within your trip dates.',
        [{ field: 'visitDate', issue: 'Outside trip dates' }],
      );
    }
    Object.assign(item, {
      visitDate,
      startTime,
      endTime,
      ...(b.notes !== undefined && { notes: b.notes || null }),
    });
    return ok(toTripItem(ctx.db, item, t, ctx.userId()));
  });

  r.delete('/trips/:id/items/:itemId', (ctx) => {
    const t = ownTrip(ctx);
    if (!ctx.db.tripItems.some((i) => i.id === ctx.params.itemId && i.tripId === t.id))
      throw notFound('We could not find that item.');
    ctx.db.tripItems = ctx.db.tripItems.filter((i) => i.id !== ctx.params.itemId);
    ctx.db.tripItems
      .filter((i) => i.tripId === t.id)
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .forEach((i, idx) => (i.displayOrder = idx + 1));
    return noContent();
  });
  void HttpError;
  void conflict;
}
