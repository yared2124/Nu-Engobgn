import { ErrorCode, LIMITS, phoneE164 } from '@nu/shared';
import { z } from 'zod';
import type { UserExport } from '../../../types/api';
import { MOCK_VERIFICATION_CODE } from '../constants';
import { mockHash } from '../crypto';
import { HttpError, conflict } from '../errors';
import { toBooking, toReview, toTripDetail, toUser } from '../mappers';
import { noContent, ok, type Router } from '../router';
import { parse } from '../util';

export function userRoutes(r: Router) {
  const me = (ctx: Parameters<Parameters<Router['get']>[1]>[0]) =>
    ctx.db.users.find((u) => u.id === ctx.userId())!;

  r.get('/users/me', (ctx) => ok(toUser(me(ctx))));

  r.patch('/users/me', (ctx) => {
    const user = me(ctx);
    const b = parse(
      z.object({
        name: z.string().trim().min(1).max(LIMITS.NAME_MAX).optional(),
        phone: phoneE164.nullable().optional(),
        imageUrl: z.string().trim().min(1).max(2048).nullable().optional(),
      }),
      ctx.body,
    );
    if (b.name !== undefined) user.name = b.name;
    if (b.phone !== undefined) user.phone = b.phone;
    if (b.imageUrl !== undefined) user.imageUrl = b.imageUrl;
    return ok(toUser(user));
  });

  // Email change requires re-verification of the new address (FR-USR-02).
  r.post('/users/me/email', (ctx) => {
    const user = me(ctx);
    const b = parse(
      z.object({ newEmail: z.string().trim().toLowerCase().email(), password: z.string().min(1) }),
      ctx.body,
    );
    if (user.passwordHash !== mockHash(b.password))
      throw new HttpError(401, ErrorCode.INVALID_CREDENTIALS, 'Password is incorrect.');
    if (
      ctx.db.users.some(
        (u) =>
          u.id !== user.id &&
          u.status !== 'DELETED' &&
          (u.email.toLowerCase() === b.newEmail || u.pendingEmail?.toLowerCase() === b.newEmail),
      )
    ) {
      throw conflict(ErrorCode.EMAIL_ALREADY_REGISTERED, 'That email cannot be used.');
    }
    user.pendingEmail = b.newEmail;
    user.verifyCode = MOCK_VERIFICATION_CODE;
    return ok(toUser(user));
  });

  r.get('/users/me/preferences', (ctx) =>
    ok({ bookingUpdates: true, promotions: me(ctx).promotions }),
  );
  r.put('/users/me/preferences', (ctx) => {
    const user = me(ctx);
    const b = parse(z.object({ promotions: z.boolean() }), ctx.body);
    user.promotions = b.promotions;
    return ok({ bookingUpdates: true, promotions: user.promotions });
  });

  r.post('/users/me/device-tokens', (ctx) => {
    const uid = ctx.userId();
    const b = parse(
      z.object({ token: z.string().min(1), platform: z.enum(['ANDROID', 'IOS']) }),
      ctx.body,
    );
    ctx.db.deviceTokens = ctx.db.deviceTokens.filter((t) => t.token !== b.token);
    ctx.db.deviceTokens.push({ userId: uid, ...b });
    return noContent();
  });
  r.delete('/users/me/device-tokens', (ctx) => {
    const uid = ctx.userId();
    const b = parse(z.object({ token: z.string().min(1) }), ctx.body);
    ctx.db.deviceTokens = ctx.db.deviceTokens.filter(
      (t) => !(t.token === b.token && t.userId === uid),
    );
    return noContent();
  });

  r.get('/users/me/export', (ctx) => {
    const user = me(ctx);
    const out: UserExport = {
      exportedAt: ctx.now.toISOString(),
      user: toUser(user),
      favorites: ctx.db.favorites.filter((f) => f.userId === user.id).map((f) => f.destinationId),
      trips: ctx.db.trips
        .filter((t) => t.userId === user.id)
        .map((t) => toTripDetail(ctx.db, t, user.id)),
      bookings: ctx.db.bookings.filter((b) => b.userId === user.id).map(toBooking),
      reviews: ctx.db.reviews
        .filter((x) => x.userId === user.id)
        .map((x) => toReview(ctx.db, x, user.id)),
    };
    return ok(out);
  });

  // Account deletion (FR-AUTH-09): personal data removed, booking history kept anonymized (PRV-05).
  r.delete('/users/me', (ctx) => {
    const user = me(ctx);
    const b = parse(z.object({ password: z.string().min(1) }), ctx.body);
    if (user.passwordHash !== mockHash(b.password))
      throw new HttpError(401, ErrorCode.INVALID_CREDENTIALS, 'Password is incorrect.');
    const db = ctx.db;
    const tripIds = new Set(db.trips.filter((t) => t.userId === user.id).map((t) => t.id));
    db.tripItems = db.tripItems.filter((i) => !tripIds.has(i.tripId));
    db.trips = db.trips.filter((t) => t.userId !== user.id);
    db.favorites = db.favorites.filter((f) => f.userId !== user.id);
    db.notifications = db.notifications.filter((n) => n.userId !== user.id);
    db.deviceTokens = db.deviceTokens.filter((t) => t.userId !== user.id);
    for (const bk of db.bookings)
      if (bk.userId === user.id)
        Object.assign(bk, { contactName: 'Deleted user', contactPhone: '', userNote: null });
    for (const s of db.sessions) if (s.userId === user.id) s.revokedAt ??= ctx.now.getTime();
    Object.assign(user, {
      status: 'DELETED',
      email: `deleted-${user.id}@deleted.invalid`,
      name: 'Deleted user',
      phone: null,
      imageUrl: null,
      pendingEmail: null,
      verifyCode: null,
      resetCode: null,
    });
    return noContent();
  });
}
