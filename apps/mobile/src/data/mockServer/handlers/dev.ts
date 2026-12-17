import { z } from 'zod';
import { applyTransition } from '../bookingLogic';
import { notFound } from '../errors';
import { toBooking } from '../mappers';
import { noContent, ok, type Router } from '../router';
import { notify, parse } from '../util';

/**
 * MOCK-ONLY routes that stand in for the admin dashboard and background jobs, so every user-facing status
 * and notification can be tested in the app. They do not exist in the real API and are never called when
 * EXPO_PUBLIC_USE_MOCK=false.
 */
export function devRoutes(r: Router) {
  const booking = (ctx: Parameters<Parameters<Router['get']>[1]>[0]) => {
    const b = ctx.db.bookings.find((x) => x.id === ctx.params.id);
    if (!b) throw notFound('Booking not found.');
    return b;
  };
  r.post('/__dev/bookings/:id/confirm', (ctx) => {
    const b = booking(ctx);
    const { note } = parse(z.object({ note: z.string().optional() }), ctx.body);
    applyTransition(ctx.db, b, 'CONFIRMED', 'ADMIN', ctx.now, {
      adminNote: note ?? 'Availability confirmed. The provider will contact you with arrangements.',
      noteVisible: true,
    });
    return ok(toBooking(b));
  });
  r.post('/__dev/bookings/:id/reject', (ctx) => {
    const b = booking(ctx);
    const { reason } = parse(z.object({ reason: z.string().min(10).optional() }), ctx.body);
    const text = reason ?? 'No availability for the requested dates.';
    applyTransition(ctx.db, b, 'REJECTED', 'ADMIN', ctx.now, {
      reason: text,
      adminNote: text,
      noteVisible: true,
    });
    return ok(toBooking(b));
  });
  r.post('/__dev/bookings/:id/cancel', (ctx) => {
    const b = booking(ctx);
    applyTransition(ctx.db, b, 'CANCELLED', 'ADMIN', ctx.now, {
      reason: 'Cancelled by the administrator.',
    });
    return ok(toBooking(b));
  });
  r.post('/__dev/bookings/:id/expire', (ctx) => {
    const b = booking(ctx);
    applyTransition(ctx.db, b, 'EXPIRED', 'SYSTEM', ctx.now);
    return ok(toBooking(b));
  });
  r.get('/__dev/reviews/pending', (ctx) =>
    ok(
      ctx.db.reviews
        .filter((x) => x.status === 'PENDING')
        .map((x) => ({
          id: x.id,
          rating: x.rating,
          comment: x.comment,
          destination: ctx.db.destinations.find((d) => d.id === x.destinationId)?.name ?? '',
        })),
    ),
  );
  r.post('/__dev/reviews/:id/publish', (ctx) => {
    const rv = ctx.db.reviews.find((x) => x.id === ctx.params.id);
    if (!rv) throw notFound('Review not found.');
    rv.status = 'PUBLISHED';
    const dest = ctx.db.destinations.find((d) => d.id === rv.destinationId);
    notify(
      ctx.db,
      rv.userId,
      'REVIEW_MODERATION',
      'Review published',
      `Your review of ${dest?.name ?? 'a destination'} is now visible.`,
      null,
      ctx.now,
    );
    return noContent();
  });
  r.post('/__dev/reviews/:id/hide', (ctx) => {
    const rv = ctx.db.reviews.find((x) => x.id === ctx.params.id);
    if (!rv) throw notFound('Review not found.');
    rv.status = 'HIDDEN';
    notify(
      ctx.db,
      rv.userId,
      'REVIEW_MODERATION',
      'Review hidden',
      'Your review did not meet our guidelines and is hidden.',
      null,
      ctx.now,
    );
    return noContent();
  });
}
