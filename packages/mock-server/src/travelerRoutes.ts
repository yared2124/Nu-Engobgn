import {
  createBookingSchema,
  createReviewSchema,
  createTripItemSchema,
  createTripSchema,
  dateOnly,
  ErrorCode,
  googleAuthSchema,
  LIMITS,
  loginSchema,
  phoneE164,
  registerSchema,
} from '@nu/shared';
import { z } from 'zod';
import {
  addDays,
  addMonths,
  applyBookingTransition,
  conflict,
  created,
  forbidden,
  haversineKm,
  HttpError,
  invalid,
  issueSession,
  MOCK_VERIFICATION_CODE,
  mockHash,
  noContent,
  notFound,
  notify,
  ok,
  pageOf,
  parse,
  rateLimit,
  rotate,
  searchScore,
  todayEat,
  unprocessable,
  uuid,
  type Ctx,
  type Router,
} from './helpers';
import { normalizeUploadUrl } from './uploads';
import type {
  BookingRow,
  DestinationRow,
  NotificationRow,
  ReviewRow,
  ServiceRow,
  SharedDb,
  TripItemRow,
  TripRow,
  UserRow,
} from './types';

export function ratingStats(
  db: SharedDb,
  destinationId: string,
): { avgRating: number; reviewCount: number } {
  const rs = db.reviews.filter(
    (r) => r.destinationId === destinationId && r.status === 'PUBLISHED',
  );
  if (rs.length === 0) return { avgRating: 0, reviewCount: 0 };
  return {
    avgRating: Math.round((rs.reduce((s, r) => s + r.rating, 0) / rs.length) * 10) / 10,
    reviewCount: rs.length,
  };
}

function toUser(u: UserRow) {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    phone: u.phone,
    role: u.role,
    status: u.status,
    emailVerified: !!u.emailVerifiedAt,
    pendingEmail: u.pendingEmail,
    imageUrl: u.imageUrl,
    createdAt: u.createdAt,
  };
}

function toSummary(
  db: SharedDb,
  d: DestinationRow,
  userId: string | null,
  from?: { lat: number; lng: number },
) {
  const stats = ratingStats(db, d.id);
  const cats = d.categoryIds
    .map((id) => db.categories.find((c) => c.id === id)?.name)
    .filter((x): x is string => !!x);
  const cover = d.images.find((i) => i.isCover) ?? d.images[0];
  return {
    id: d.id,
    slug: d.slug,
    name: d.name,
    summary: d.summary,
    region: d.region,
    city: d.city,
    coverImageUrl: cover?.url ?? null,
    ...stats,
    categories: cats,
    latitude: d.latitude,
    longitude: d.longitude,
    isFavorite:
      !!userId && db.favorites.some((f) => f.userId === userId && f.destinationId === d.id),
    ...(from && d.latitude != null && d.longitude != null
      ? {
          distanceKm:
            Math.round(haversineKm(from.lat, from.lng, d.latitude, d.longitude) * 10) / 10,
        }
      : {}),
  };
}

function toDetail(db: SharedDb, d: DestinationRow, userId: string | null) {
  return {
    ...toSummary(db, d, userId),
    description: d.description,
    images: d.images.map((i) => ({ url: i.url, caption: i.caption, alt: i.alt })),
    attractions: d.attractions,
    bestSeason: d.bestSeason,
    entryFeeNote: d.entryFeeNote,
    openingHoursNote: d.openingHoursNote,
    accessibilityNote: d.accessibilityNote,
    advisoryNote: d.advisoryNote,
    elevationMeters: d.elevationMeters,
    climateNote: d.climateNote,
    etiquetteNote: d.etiquetteNote,
    recommendedDuration: d.recommendedDuration,
    lastVerifiedAt: d.lastVerifiedAt,
  };
}

function toReview(db: SharedDb, r: ReviewRow, userId: string | null) {
  const author = db.users.find((u) => u.id === r.userId);
  const helpfulIds = r.helpfulUserIds ?? [];
  const verifiedStay = db.bookings.some(
    (b) => b.userId === r.userId && (b.status === 'COMPLETED' || b.status === 'CONFIRMED'),
  );
  return {
    id: r.id,
    destinationId: r.destinationId,
    authorName: author && author.status !== 'DELETED' ? author.name : 'Former traveler',
    rating: r.rating,
    comment: r.comment,
    photos: r.photos ?? [],
    helpfulCount: helpfulIds.length,
    viewerFoundHelpful: !!userId && helpfulIds.includes(userId),
    verifiedStay,
    status: r.status,
    isMine: r.userId === userId,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  };
}

function toTrip(db: SharedDb, t: TripRow) {
  return {
    id: t.id,
    title: t.title,
    description: t.description,
    startDate: t.startDate,
    endDate: t.endDate,
    status: t.status,
    itemCount: db.tripItems.filter((i) => i.tripId === t.id).length,
    createdAt: t.createdAt,
  };
}

function toTripItem(db: SharedDb, i: TripItemRow, trip: TripRow, userId: string) {
  const d = db.destinations.find((x) => x.id === i.destinationId)!;
  return {
    id: i.id,
    tripId: i.tripId,
    destination: { ...toSummary(db, d, userId), available: d.status === 'PUBLISHED' },
    visitDate: i.visitDate,
    startTime: i.startTime,
    endTime: i.endTime,
    notes: i.notes,
    displayOrder: i.displayOrder,
    outOfRange: !!i.visitDate && (i.visitDate < trip.startDate || i.visitDate > trip.endDate),
  };
}

function toTripDetail(db: SharedDb, t: TripRow, userId: string) {
  const items = db.tripItems
    .filter((i) => i.tripId === t.id)
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .map((i) => toTripItem(db, i, t, userId));
  return { ...toTrip(db, t), items };
}

function toServiceSummary(db: SharedDb, s: ServiceRow) {
  const p = db.providers.find((x) => x.id === s.providerId)!;
  const cover = s.images.find((i) => i.isCover) ?? s.images[0];
  return {
    id: s.id,
    type: s.type,
    name: s.name,
    summary: s.summary,
    provider: { id: p.id, name: p.name, isVerified: p.isVerified, region: p.region },
    region: p.region,
    priceFromEtb: s.priceFromEtb,
    priceToEtb: s.priceToEtb,
    maxGuests: s.maxGuests,
    coverImageUrl: cover?.url ?? null,
  };
}

function toServiceDetail(db: SharedDb, s: ServiceRow) {
  const p = db.providers.find((x) => x.id === s.providerId)!;
  return {
    ...toServiceSummary(db, s),
    description: s.description,
    phone: p.phone,
    email: p.email,
    website: p.website,
    address: p.address,
    latitude: p.latitude,
    longitude: p.longitude,
    images: s.images.map((i) => ({ url: i.url, caption: i.caption, alt: i.alt })),
    details: s.details,
    cancellationNote: s.cancellationNote,
  };
}

function toBooking(b: BookingRow) {
  return {
    id: b.id,
    status: b.status,
    service: b.serviceSnapshot,
    startDate: b.startDate,
    endDate: b.endDate,
    guestCount: b.guestCount,
    contactName: b.contactName,
    contactPhone: b.contactPhone,
    userNote: b.userNote,
    adminNote: b.adminNoteVisibleToUser ? b.adminNote : null,
    tripId: b.tripId,
    createdAt: b.createdAt,
    expiresAt: b.expiresAt,
    history: b.history.map((h) => ({ status: h.toStatus, at: h.createdAt, reason: h.reason })),
  };
}

function toNotification(n: NotificationRow) {
  return {
    id: n.id,
    type: n.type,
    title: n.title,
    body: n.body,
    data: n.data,
    readAt: n.readAt,
    createdAt: n.createdAt,
  };
}

const SORTS = ['relevance', 'name', 'rating', 'newest', 'distance'] as const;
const timeRe = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:mm');
const priceBandOf = (from: number | null) =>
  from == null ? 'unknown' : from <= 3000 ? 'low' : from <= 12000 ? 'mid' : 'high';

export function registerTravelerRoutes(r: Router) {
  r.get('/health', (ctx) => ok({ status: 'ok', mode: 'shared-mock', time: ctx.now.toISOString() }));

  // ── Auth ──
  r.post('/auth/register', (ctx) => {
    const body = parse(registerSchema, ctx.body);
    rateLimit(ctx.db, ctx.now, 'register', 20, 3600_000);
    const email = body.email.toLowerCase();
    if (
      ctx.db.users.some(
        (u) =>
          u.status !== 'DELETED' &&
          (u.email.toLowerCase() === email || u.pendingEmail?.toLowerCase() === email),
      )
    ) {
      throw conflict(
        ErrorCode.EMAIL_ALREADY_REGISTERED,
        'We could not create an account with these details. Try logging in instead.',
      );
    }
    const user: UserRow = {
      id: uuid(),
      email,
      passwordHash: mockHash(body.password),
      role: 'TOURIST',
      status: 'UNVERIFIED',
      name: body.name,
      phone: null,
      imageUrl: null,
      emailVerifiedAt: null,
      pendingEmail: null,
      verifyCode: MOCK_VERIFICATION_CODE,
      resetCode: null,
      failedLogins: 0,
      lockedUntil: null,
      promotions: false,
      mfaEnabled: false,
      lastLoginAt: ctx.now.toISOString(),
      createdAt: ctx.now.toISOString(),
    };
    ctx.db.users.push(user);
    return created({ user: toUser(user), ...issueSession(ctx.db, user, ctx.now) });
  });

  r.post('/auth/login', (ctx) => {
    const body = parse(loginSchema, ctx.body);
    const user = ctx.db.users.find(
      (u) => u.email.toLowerCase() === body.email && u.status !== 'DELETED',
    );
    if (user?.lockedUntil && user.lockedUntil > ctx.now.getTime()) {
      throw new HttpError(
        429,
        ErrorCode.ACCOUNT_LOCKED,
        'Too many failed attempts. Try again in 15 minutes or reset your password.',
      );
    }
    if (!user || user.passwordHash !== mockHash(body.password)) {
      if (user) {
        user.failedLogins += 1;
        if (user.failedLogins >= 5) {
          user.lockedUntil = ctx.now.getTime() + 15 * 60_000;
          user.failedLogins = 0;
        }
      }
      throw new HttpError(401, ErrorCode.INVALID_CREDENTIALS, 'Email or password is incorrect.');
    }
    if (user.status === 'SUSPENDED') throw forbidden('This account is suspended. Contact support.');
    user.failedLogins = 0;
    user.lockedUntil = null;
    return ok({ user: toUser(user), ...issueSession(ctx.db, user, ctx.now) });
  });

  r.post('/auth/google', (ctx) => {
    const body = parse(googleAuthSchema, ctx.body);
    rateLimit(ctx.db, ctx.now, 'google-auth', 30, 3600_000);
    const email = body.email.toLowerCase();
    const existing = ctx.db.users.find(
      (u) => u.email.toLowerCase() === email && u.status !== 'DELETED',
    );
    if (existing) {
      if (existing.status === 'SUSPENDED')
        throw forbidden('This account is suspended. Contact support.');
      if (!existing.emailVerifiedAt) {
        existing.emailVerifiedAt = ctx.now.toISOString();
        existing.status = 'ACTIVE';
        existing.verifyCode = null;
      }
      if (!existing.imageUrl && body.imageUrl) existing.imageUrl = body.imageUrl;
      existing.failedLogins = 0;
      existing.lockedUntil = null;
      existing.lastLoginAt = ctx.now.toISOString();
      return ok({ user: toUser(existing), ...issueSession(ctx.db, existing, ctx.now) });
    }
    const user: UserRow = {
      id: uuid(),
      email,
      passwordHash: mockHash(`google-oauth:${uuid()}`),
      role: 'TOURIST',
      status: 'ACTIVE',
      name: body.name,
      phone: null,
      imageUrl: body.imageUrl ?? null,
      emailVerifiedAt: ctx.now.toISOString(),
      pendingEmail: null,
      verifyCode: null,
      resetCode: null,
      failedLogins: 0,
      lockedUntil: null,
      promotions: false,
      mfaEnabled: false,
      lastLoginAt: ctx.now.toISOString(),
      createdAt: ctx.now.toISOString(),
    };
    ctx.db.users.push(user);
    return created({ user: toUser(user), ...issueSession(ctx.db, user, ctx.now) });
  });

  r.post('/auth/refresh', (ctx) => {
    const { refreshToken } = parse(z.object({ refreshToken: z.string().min(1) }), ctx.body);
    const out = rotate(ctx.db, refreshToken, ctx.now);
    return ok({
      user: toUser(out.user),
      accessToken: out.accessToken,
      refreshToken: out.refreshToken,
    });
  });

  r.post('/auth/logout', (ctx) => {
    const { refreshToken } = parse(z.object({ refreshToken: z.string().optional() }), ctx.body);
    const sid = refreshToken?.split('.')[1];
    const s = ctx.db.sessions.find((x) => x.id === sid);
    if (s) s.revokedAt ??= ctx.now.getTime();
    return noContent();
  });

  r.post('/auth/logout-all', (ctx) => {
    const uid = ctx.userId();
    for (const s of ctx.db.sessions) if (s.userId === uid) s.revokedAt ??= ctx.now.getTime();
    return noContent();
  });

  r.post('/auth/verify-email', (ctx) => {
    const user = ctx.db.users.find((u) => u.id === ctx.userId())!;
    const { code } = parse(z.object({ code: z.string().length(6) }), ctx.body);
    rateLimit(ctx.db, ctx.now, `verify:${user.id}`, 10, 3600_000);
    if (!user.verifyCode || user.verifyCode !== code) {
      throw new HttpError(400, ErrorCode.VALIDATION_FAILED, 'That code is not correct.', [
        { field: 'code', issue: 'Incorrect code' },
      ]);
    }
    if (user.pendingEmail) {
      user.email = user.pendingEmail;
      user.pendingEmail = null;
    }
    user.emailVerifiedAt = ctx.now.toISOString();
    user.status = 'ACTIVE';
    user.verifyCode = null;
    return ok({ user: toUser(user) });
  });

  r.post('/auth/resend-verification', (ctx) => {
    const user = ctx.db.users.find((u) => u.id === ctx.userId())!;
    rateLimit(ctx.db, ctx.now, `resend:${user.id}`, 3, 3600_000);
    if (user.emailVerifiedAt && !user.pendingEmail) return ok({ sent: false });
    user.verifyCode = MOCK_VERIFICATION_CODE;
    return ok({ sent: true });
  });

  r.post('/auth/forgot-password', (ctx) => {
    const { email } = parse(z.object({ email: z.string().trim().toLowerCase().email() }), ctx.body);
    rateLimit(ctx.db, ctx.now, 'forgot', 10, 3600_000);
    const user = ctx.db.users.find(
      (u) => u.email.toLowerCase() === email && u.status !== 'DELETED',
    );
    if (user) user.resetCode = MOCK_VERIFICATION_CODE;
    return ok({ ok: true });
  });

  r.post('/auth/reset-password', (ctx) => {
    const b = parse(
      z.object({
        email: z.string().trim().toLowerCase().email(),
        code: z.string().length(6),
        newPassword: z.string().min(LIMITS.PASSWORD_MIN).max(LIMITS.PASSWORD_MAX),
      }),
      ctx.body,
    );
    const user = ctx.db.users.find(
      (u) => u.email.toLowerCase() === b.email && u.status !== 'DELETED',
    );
    if (!user || !user.resetCode || user.resetCode !== b.code) {
      throw new HttpError(
        400,
        ErrorCode.VALIDATION_FAILED,
        'That code is not correct or has expired.',
        [{ field: 'code', issue: 'Incorrect or expired code' }],
      );
    }
    user.passwordHash = mockHash(b.newPassword);
    user.resetCode = null;
    user.failedLogins = 0;
    user.lockedUntil = null;
    for (const s of ctx.db.sessions) if (s.userId === user.id) s.revokedAt ??= ctx.now.getTime();
    return ok({ ok: true });
  });

  // ── Users ──
  const me = (ctx: Ctx) => ctx.db.users.find((u) => u.id === ctx.userId())!;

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
    if (b.imageUrl !== undefined)
      user.imageUrl = b.imageUrl ? normalizeUploadUrl(b.imageUrl) : null;
    return ok(toUser(user));
  });
  r.post('/users/me/email', (ctx) => {
    const user = me(ctx);
    const b = parse(
      z.object({ newEmail: z.string().trim().toLowerCase().email(), password: z.string().min(1) }),
      ctx.body,
    );
    if (user.passwordHash !== mockHash(b.password)) {
      throw new HttpError(401, ErrorCode.INVALID_CREDENTIALS, 'Password is incorrect.');
    }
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
    return ok({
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
    });
  });
  r.delete('/users/me', (ctx) => {
    const user = me(ctx);
    const b = parse(z.object({ password: z.string().min(1) }), ctx.body);
    if (user.passwordHash !== mockHash(b.password)) {
      throw new HttpError(401, ErrorCode.INVALID_CREDENTIALS, 'Password is incorrect.');
    }
    const db = ctx.db;
    const tripIds = new Set(db.trips.filter((t) => t.userId === user.id).map((t) => t.id));
    db.tripItems = db.tripItems.filter((i) => !tripIds.has(i.tripId));
    db.trips = db.trips.filter((t) => t.userId !== user.id);
    db.favorites = db.favorites.filter((f) => f.userId !== user.id);
    db.notifications = db.notifications.filter((n) => n.userId !== user.id);
    db.deviceTokens = db.deviceTokens.filter((t) => t.userId !== user.id);
    for (const bk of db.bookings) {
      if (bk.userId === user.id)
        Object.assign(bk, { contactName: 'Deleted user', contactPhone: '', userNote: null });
    }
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

  // ── Catalog ──
  const publishedDest = (ctx: Ctx, id: string): DestinationRow => {
    const d = ctx.db.destinations.find((x) => x.id === id && x.status === 'PUBLISHED');
    if (!d) throw notFound('That destination is not available.');
    return d;
  };

  r.get('/categories', (ctx) =>
    ok(ctx.db.categories.map((c) => ({ id: c.id, name: c.name, slug: c.slug }))),
  );
  r.get('/regions', (ctx) => {
    const set = new Set(
      ctx.db.destinations.filter((d) => d.status === 'PUBLISHED').map((d) => d.region),
    );
    return ok([...set].sort());
  });
  r.get('/destinations', (ctx) => {
    const uid = ctx.optionalUserId();
    const q = ctx.query;
    const sort = q.sort ?? (q.q ? 'relevance' : 'rating');
    if (!SORTS.includes(sort as (typeof SORTS)[number])) {
      throw invalid('Unknown sort option.', [
        { field: 'sort', issue: `Use one of: ${SORTS.join(', ')}` },
      ]);
    }
    const lat = q.lat !== undefined ? Number(q.lat) : undefined;
    const lng = q.lng !== undefined ? Number(q.lng) : undefined;
    if (
      (q.lat !== undefined || q.lng !== undefined) &&
      (!Number.isFinite(lat) || !Number.isFinite(lng))
    ) {
      throw invalid('lat and lng must both be numbers.');
    }
    if (sort === 'distance' && (lat === undefined || lng === undefined)) {
      throw invalid('Sorting by distance needs your location.', [
        { field: 'lat', issue: 'Required for distance' },
      ]);
    }
    const minRating = q.minRating ? Number(q.minRating) : 0;
    if (!Number.isFinite(minRating) || minRating < 0 || minRating > 5) {
      throw invalid('minRating must be between 0 and 5.', [
        { field: 'minRating', issue: 'Invalid' },
      ]);
    }
    const from = lat !== undefined && lng !== undefined ? { lat, lng } : undefined;

    let rows = ctx.db.destinations.filter((d) => d.status === 'PUBLISHED');
    if (q.category) {
      const cat = ctx.db.categories.find((c) => c.slug === q.category);
      rows = cat ? rows.filter((d) => d.categoryIds.includes(cat.id)) : [];
    }
    if (q.region) rows = rows.filter((d) => d.region.toLowerCase() === q.region!.toLowerCase());
    if (minRating > 0) rows = rows.filter((d) => ratingStats(ctx.db, d.id).avgRating >= minRating);

    const scores = new Map<string, number>();
    if (q.q?.trim()) {
      rows = rows.filter((d) => {
        const cats = d.categoryIds
          .map((id) => ctx.db.categories.find((c) => c.id === id)?.name ?? '')
          .join(' ');
        const s = searchScore(
          [
            { text: d.name, weight: 5 },
            { text: d.city ?? '', weight: 3 },
            { text: d.region, weight: 3 },
            { text: cats, weight: 2 },
            { text: d.summary, weight: 1 },
            { text: d.attractions.map((a) => a.name).join(' '), weight: 2 },
          ],
          q.q!,
        );
        scores.set(d.id, s);
        return s > 0;
      });
    }

    const summaries = rows.map((d) => ({ row: d, dto: toSummary(ctx.db, d, uid, from) }));
    summaries.sort((a, b) => {
      switch (sort) {
        case 'name':
          return a.dto.name.localeCompare(b.dto.name);
        case 'newest':
          return (b.row.publishedAt ?? '').localeCompare(a.row.publishedAt ?? '');
        case 'distance':
          return (a.dto.distanceKm ?? 1e9) - (b.dto.distanceKm ?? 1e9);
        case 'relevance':
          return (
            (scores.get(b.row.id) ?? 0) - (scores.get(a.row.id) ?? 0) ||
            a.dto.name.localeCompare(b.dto.name)
          );
        default:
          return (
            b.dto.avgRating - a.dto.avgRating ||
            b.dto.reviewCount - a.dto.reviewCount ||
            a.dto.name.localeCompare(b.dto.name)
          );
      }
    });
    return ok(
      pageOf(
        summaries.map((s) => s.dto),
        q,
      ),
    );
  });

  r.get('/destinations/slug/:slug', (ctx) => {
    const d = ctx.db.destinations.find(
      (x) => x.slug === ctx.params.slug && x.status === 'PUBLISHED',
    );
    if (!d) throw notFound('That destination is not available.');
    return ok(toDetail(ctx.db, d, ctx.optionalUserId()));
  });
  r.get('/destinations/:id', (ctx) =>
    ok(toDetail(ctx.db, publishedDest(ctx, ctx.params.id!), ctx.optionalUserId())),
  );
  r.get('/destinations/:id/attractions', (ctx) =>
    ok(publishedDest(ctx, ctx.params.id!).attractions),
  );
  r.get('/destinations/:id/nearby', (ctx) => {
    const d = publishedDest(ctx, ctx.params.id!);
    if (d.latitude == null || d.longitude == null) return ok([]);
    const uid = ctx.optionalUserId();
    const here = { lat: d.latitude, lng: d.longitude };
    const items = ctx.db.destinations
      .filter(
        (x) =>
          x.status === 'PUBLISHED' && x.id !== d.id && x.latitude != null && x.longitude != null,
      )
      .map((x) => toSummary(ctx.db, x, uid, here))
      .sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0))
      .slice(0, 5);
    return ok(items);
  });

  // ── Favorites ──
  r.get('/users/me/favorites', (ctx) => {
    const uid = ctx.userId();
    const items = ctx.db.favorites
      .filter((f) => f.userId === uid)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((f) =>
        ctx.db.destinations.find((d) => d.id === f.destinationId && d.status === 'PUBLISHED'),
      )
      .filter((d): d is DestinationRow => !!d)
      .map((d) => toSummary(ctx.db, d, uid));
    return ok(pageOf(items, ctx.query));
  });
  r.put('/users/me/favorites/:destinationId', (ctx) => {
    const uid = ctx.userId();
    const d = publishedDest(ctx, ctx.params.destinationId!);
    if (!ctx.db.favorites.some((f) => f.userId === uid && f.destinationId === d.id)) {
      ctx.db.favorites.push({ userId: uid, destinationId: d.id, createdAt: ctx.now.toISOString() });
    }
    return noContent();
  });
  r.delete('/users/me/favorites/:destinationId', (ctx) => {
    const uid = ctx.userId();
    ctx.db.favorites = ctx.db.favorites.filter(
      (f) => !(f.userId === uid && f.destinationId === ctx.params.destinationId),
    );
    return noContent();
  });

  // ── Reviews ──
  r.get('/destinations/:id/reviews', (ctx) => {
    const d = publishedDest(ctx, ctx.params.id!);
    const uid = ctx.optionalUserId();
    const rows = ctx.db.reviews
      .filter(
        (x) =>
          x.destinationId === d.id &&
          (x.status === 'PUBLISHED' ||
            (x.userId === uid && (x.status === 'PENDING' || x.status === 'HIDDEN'))),
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((x) => toReview(ctx.db, x, uid));
    return ok({ ...pageOf(rows, ctx.query), ...ratingStats(ctx.db, d.id) });
  });
  r.post('/destinations/:id/reviews', (ctx) => {
    const uid = ctx.userId();
    const user = ctx.db.users.find((u) => u.id === uid)!;
    if (!user.emailVerifiedAt) {
      throw new HttpError(
        403,
        ErrorCode.EMAIL_NOT_VERIFIED,
        'Verify your email to write a review.',
      );
    }
    const d = publishedDest(ctx, ctx.params.id!);
    const b = parse(createReviewSchema, ctx.body);
    if (
      ctx.db.reviews.some(
        (x) => x.userId === uid && x.destinationId === d.id && x.status !== 'REMOVED',
      )
    ) {
      throw conflict(
        ErrorCode.REVIEW_ALREADY_EXISTS,
        'You already reviewed this place. You can edit your review instead.',
      );
    }
    rateLimit(ctx.db, ctx.now, `review:${uid}`, 5, 3600_000);
    const now = ctx.now.toISOString();
    const row: ReviewRow = {
      id: uuid(),
      userId: uid,
      destinationId: d.id,
      rating: b.rating,
      comment: b.comment || null,
      photos: b.photos ?? [],
      helpfulUserIds: [],
      status: 'PENDING',
      moderationReason: null,
      createdAt: now,
      updatedAt: now,
    };
    ctx.db.reviews.unshift(row);
    return created(toReview(ctx.db, row, uid));
  });
  const ownReview = (ctx: Ctx) => {
    const uid = ctx.userId();
    const rv = ctx.db.reviews.find(
      (x) => x.id === ctx.params.id && x.userId === uid && x.status !== 'REMOVED',
    );
    if (!rv) throw notFound('We could not find that review.');
    return rv;
  };
  r.patch('/reviews/:id', (ctx) => {
    const rv = ownReview(ctx);
    const b = parse(
      createReviewSchema.partial().extend({
        rating: z.number().int().min(1).max(5).optional(),
        comment: z.string().trim().max(LIMITS.REVIEW_COMMENT_MAX).nullable().optional(),
      }),
      ctx.body,
    );
    if (b.rating !== undefined) rv.rating = b.rating;
    if (b.comment !== undefined) rv.comment = b.comment || null;
    if (b.photos !== undefined) rv.photos = b.photos;
    if (rv.status === 'PUBLISHED') rv.status = 'PENDING';
    rv.updatedAt = ctx.now.toISOString();
    return ok(toReview(ctx.db, rv, ctx.userId()));
  });
  r.delete('/reviews/:id', (ctx) => {
    const rv = ownReview(ctx);
    ctx.db.reviews = ctx.db.reviews.filter((x) => x.id !== rv.id);
    return noContent();
  });
  r.post('/reviews/:id/report', (ctx) => {
    const uid = ctx.userId();
    const rv = ctx.db.reviews.find((x) => x.id === ctx.params.id && x.status === 'PUBLISHED');
    if (!rv) throw notFound('We could not find that review.');
    if (rv.userId === uid) throw forbidden('You cannot report your own review.');
    const b = parse(z.object({ reason: z.string().trim().min(3).max(300) }), ctx.body);
    if (!ctx.db.reviewReports.some((x) => x.reviewId === rv.id && x.reporterId === uid)) {
      ctx.db.reviewReports.push({
        id: uuid(),
        reviewId: rv.id,
        reporterId: uid,
        reason: b.reason,
        status: 'OPEN',
        createdAt: ctx.now.toISOString(),
      });
    }
    return created({ reported: true });
  });
  r.post('/reviews/:id/helpful', (ctx) => {
    const uid = ctx.userId();
    const rv = ctx.db.reviews.find((x) => x.id === ctx.params.id && x.status === 'PUBLISHED');
    if (!rv) throw notFound('We could not find that review.');
    if (rv.userId === uid) throw forbidden('You cannot mark your own review as helpful.');
    const votes = (rv.helpfulUserIds ??= []);
    const idx = votes.indexOf(uid);
    let viewerFoundHelpful: boolean;
    if (idx >= 0) {
      votes.splice(idx, 1);
      viewerFoundHelpful = false;
    } else {
      votes.push(uid);
      viewerFoundHelpful = true;
    }
    return ok({ helpfulCount: votes.length, viewerFoundHelpful });
  });

  // ── Trips ──
  const ownTrip = (ctx: Ctx): TripRow => {
    const uid = ctx.userId();
    const t = ctx.db.trips.find((x) => x.id === ctx.params.id && x.userId === uid);
    if (!t) throw notFound('We could not find that trip.');
    return t;
  };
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
    if (end < start) {
      throw invalid('End date cannot be before start date.', [
        { field: 'endDate', issue: 'End date cannot be before start date' },
      ]);
    }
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
    for (const bk of ctx.db.bookings) if (bk.tripId === t.id) bk.tripId = null;
    return noContent();
  });
  r.post('/trips/:id/items', (ctx) => {
    const t = ownTrip(ctx);
    const b = parse(createTripItemSchema, ctx.body);
    const items = ctx.db.tripItems.filter((i) => i.tripId === t.id);
    if (items.length >= LIMITS.ITEMS_PER_TRIP) {
      throw unprocessable(
        ErrorCode.TRIP_LIMIT_REACHED,
        `A trip can hold up to ${LIMITS.ITEMS_PER_TRIP} places.`,
      );
    }
    const d = ctx.db.destinations.find((x) => x.id === b.destinationId && x.status === 'PUBLISHED');
    if (!d) throw notFound('That destination is not available.');
    if (b.visitDate && (b.visitDate < t.startDate || b.visitDate > t.endDate)) {
      throw unprocessable(
        ErrorCode.TRIP_ITEM_OUT_OF_RANGE,
        'The visit date must fall within your trip dates.',
        [{ field: 'visitDate', issue: 'Outside trip dates' }],
      );
    }
    const row: TripItemRow = {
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
    return created(toTripItem(ctx.db, row, t, ctx.userId()));
  });
  r.put('/trips/:id/items/order', (ctx) => {
    const t = ownTrip(ctx);
    const { itemIds } = parse(z.object({ itemIds: z.array(z.string()) }), ctx.body);
    const items = ctx.db.tripItems.filter((i) => i.tripId === t.id);
    const same =
      itemIds.length === items.length &&
      new Set(itemIds).size === items.length &&
      items.every((i) => itemIds.includes(i.id));
    if (!same) {
      throw invalid('Send every item of this trip exactly once.', [
        { field: 'itemIds', issue: 'Must list all items once' },
      ]);
    }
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
          startTime: timeRe.nullable().optional(),
          endTime: timeRe.nullable().optional(),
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
    if (startTime && endTime && startTime >= endTime) {
      throw invalid('End time must be after start time.', [
        { field: 'endTime', issue: 'End time must be after start time' },
      ]);
    }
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
    if (!ctx.db.tripItems.some((i) => i.id === ctx.params.itemId && i.tripId === t.id)) {
      throw notFound('We could not find that item.');
    }
    ctx.db.tripItems = ctx.db.tripItems.filter((i) => i.id !== ctx.params.itemId);
    ctx.db.tripItems
      .filter((i) => i.tripId === t.id)
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .forEach((i, idx) => (i.displayOrder = idx + 1));
    return noContent();
  });

  // ── Services & Bookings ──
  const publishedService = (ctx: Ctx, id: string): ServiceRow => {
    const s = ctx.db.services.find((x) => x.id === id && x.status === 'PUBLISHED');
    const p = s && ctx.db.providers.find((x) => x.id === s.providerId && x.status === 'PUBLISHED');
    if (!s || !p) throw notFound('That service is not available.');
    return s;
  };

  r.get('/services', (ctx) => {
    const q = ctx.query;
    let rows = ctx.db.services.filter(
      (s) =>
        s.status === 'PUBLISHED' &&
        ctx.db.providers.some((p) => p.id === s.providerId && p.status === 'PUBLISHED'),
    );
    if (q.type) rows = rows.filter((s) => s.type === q.type);
    if (q.region) {
      rows = rows.filter(
        (s) =>
          ctx.db.providers.find((p) => p.id === s.providerId)!.region.toLowerCase() ===
          q.region!.toLowerCase(),
      );
    }
    if (q.priceBand) rows = rows.filter((s) => priceBandOf(s.priceFromEtb) === q.priceBand);
    if (q.q?.trim()) {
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
    }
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
    if (replay) return ok(toBooking(replay));

    const user = ctx.db.users.find((u) => u.id === uid)!;
    if (!user.emailVerifiedAt) {
      throw new HttpError(
        403,
        ErrorCode.EMAIL_NOT_VERIFIED,
        'Verify your email to send a booking request.',
      );
    }
    const b = parse(createBookingSchema, ctx.body);
    const svc = publishedService(ctx, b.serviceId);
    const provider = ctx.db.providers.find((p) => p.id === svc.providerId)!;
    const today = todayEat(ctx.now);

    const fieldErr = (field: string, issue: string) =>
      unprocessable(ErrorCode.VALIDATION_FAILED, issue, [{ field, issue }]);
    if (b.startDate < today) throw fieldErr('startDate', 'Start date cannot be in the past.');
    if (b.startDate > addMonths(today, LIMITS.BOOKING_LEAD_MONTHS_MAX)) {
      throw fieldErr(
        'startDate',
        `Requests can be made up to ${LIMITS.BOOKING_LEAD_MONTHS_MAX} months ahead.`,
      );
    }
    if (svc.type === 'HOTEL' && (!b.endDate || b.endDate <= b.startDate)) {
      throw fieldErr('endDate', 'Choose a check-out date after check-in.');
    }
    if (b.guestCount > svc.maxGuests)
      throw fieldErr('guestCount', `This service takes up to ${svc.maxGuests} guests.`);
    if (b.tripId && !ctx.db.trips.some((t) => t.id === b.tripId && t.userId === uid)) {
      throw notFound('We could not find that trip.');
    }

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
    if (dupe) {
      throw conflict(
        ErrorCode.BOOKING_DUPLICATE_ACTIVE,
        'You already have a pending request for this service on overlapping dates.',
      );
    }
    rateLimit(ctx.db, ctx.now, `booking:${uid}`, 10, 24 * 3600_000);

    const nowIso = ctx.now.toISOString();
    ctx.db.bookingSeq += 1;
    const row: BookingRow = {
      id: uuid(),
      code: `BK-${ctx.db.bookingSeq}`,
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
      },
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
      createdAt: nowIso,
      decidedAt: null,
      history: [
        {
          id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          fromStatus: null,
          toStatus: 'PENDING',
          actor: 'USER',
          actorName: user.name,
          reason: null,
          createdAt: nowIso,
        },
      ],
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
    const uid = ctx.userId();
    const user = ctx.db.users.find((u) => u.id === uid)!;
    const b = ctx.db.bookings.find((x) => x.id === ctx.params.id && x.userId === uid);
    if (!b) throw notFound('We could not find that booking.');
    try {
      applyBookingTransition(ctx.db, b, 'CANCELLED', 'USER', user.name, ctx.now);
    } catch {
      throw conflict(
        ErrorCode.BOOKING_INVALID_TRANSITION,
        'This request can no longer be cancelled here. Contact the provider or support.',
      );
    }
    return ok(toBooking(b));
  });

  // ── Notifications ──
  r.get('/notifications', (ctx) => {
    const uid = ctx.userId();
    const rows = ctx.db.notifications
      .filter((n) => n.userId === uid && (ctx.query.unread !== 'true' || !n.readAt))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return ok(pageOf(rows.map(toNotification), ctx.query));
  });
  r.get('/notifications/unread-count', (ctx) =>
    ok({
      count: ctx.db.notifications.filter((n) => n.userId === ctx.userId() && !n.readAt).length,
    }),
  );
  r.post('/notifications/read-all', (ctx) => {
    const uid = ctx.userId();
    for (const n of ctx.db.notifications)
      if (n.userId === uid && !n.readAt) n.readAt = ctx.now.toISOString();
    return noContent();
  });
  r.patch('/notifications/:id/read', (ctx) => {
    const n = ctx.db.notifications.find((x) => x.id === ctx.params.id && x.userId === ctx.userId());
    if (!n) throw notFound('We could not find that notification.');
    n.readAt ??= ctx.now.toISOString();
    return ok(toNotification(n));
  });

  void addDays;
}
