import {
  BookingStatus,
  ContentStatus,
  ErrorCode,
  rejectBookingSchema,
  ReviewStatus,
  Role,
  ServiceType,
  UserStatus,
} from '@nu/shared';
import { z } from 'zod';
import {
  addAudit,
  applyBookingTransition,
  conflict,
  created,
  currentAdminOf,
  invalid,
  mockHash,
  notFound,
  notify,
  ok,
  parse,
  uuid,
  type Router,
} from './helpers';
import { ratingStats } from './travelerRoutes';
import type {
  DestinationRow,
  ImageRecord,
  ProviderRow,
  ServiceRow,
  SharedDb,
  UserRow,
} from './types';
import { normalizeUploadUrl, saveUploadedImage } from './uploads';

function isPublishReady(d: DestinationRow): boolean {
  return (
    d.name.trim().length > 2 &&
    d.summary.trim().length > 10 &&
    d.latitude !== null &&
    d.longitude !== null &&
    d.images.length >= 2 &&
    Boolean(d.openingHoursNote?.trim()) &&
    Boolean(d.entryFeeNote?.trim()) &&
    Boolean(d.advisoryNote?.trim())
  );
}

/** Projects the unified SharedDb into the exact AdminStoreState shape used by apps/admin. */
export function buildAdminState(db: SharedDb) {
  const destinations = db.destinations.map((d) => {
    const stats = ratingStats(db, d.id);
    const categories = d.categoryIds
      .map((cid) => db.categories.find((c) => c.id === cid)?.name)
      .filter((x): x is string => Boolean(x));
    return {
      id: d.id,
      slug: d.slug,
      name: d.name,
      summary: d.summary,
      description: d.description,
      region: d.region,
      city: d.city,
      latitude: d.latitude,
      longitude: d.longitude,
      status: d.status,
      categories,
      images: d.images.map((img, i) => ({
        id: img.id,
        url: img.url,
        caption: img.caption ?? '',
        isCover: img.isCover ?? i === 0,
      })),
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
      avgRating: stats.avgRating,
      reviewCount: stats.reviewCount,
      publishedAt: d.publishedAt,
      updatedAt: d.updatedAt,
    };
  });

  const providers = db.providers.map((p) => ({
    id: p.id,
    name: p.name,
    description: p.description,
    phone: p.phone,
    email: p.email,
    website: p.website,
    region: p.region,
    address: p.address,
    isVerified: p.isVerified,
    verifiedAt: p.verifiedAt,
    status: p.status,
    primaryType: p.primaryType,
    services: db.services
      .filter((s) => s.providerId === p.id)
      .map((s) => ({
        id: s.id,
        providerId: s.providerId,
        type: s.type,
        name: s.name,
        description: s.description,
        priceFromEtb: s.priceFromEtb,
        priceToEtb: s.priceToEtb,
        maxGuests: s.maxGuests,
        status: s.status,
        details: s.details,
      })),
  }));

  const bookings = db.bookings.map((b) => {
    const user = db.users.find((u) => u.id === b.userId);
    return {
      id: b.id,
      code: b.code,
      userId: b.userId,
      userName: user?.name ?? b.contactName,
      userEmail: user?.email ?? '',
      serviceId: b.serviceId,
      serviceName: b.serviceSnapshot.name,
      providerName: b.serviceSnapshot.providerName,
      serviceType: b.serviceSnapshot.type,
      priceFromEtb: b.serviceSnapshot.priceFromEtb,
      priceToEtb: b.serviceSnapshot.priceToEtb,
      startDate: b.startDate,
      endDate: b.endDate,
      guestCount: b.guestCount,
      contactName: b.contactName,
      contactPhone: b.contactPhone,
      userNote: b.userNote,
      adminNote: b.adminNote,
      adminNoteVisibleToUser: b.adminNoteVisibleToUser,
      status: b.status,
      expiresAt: b.expiresAt,
      createdAt: b.createdAt,
      decidedAt: b.decidedAt,
      version: b.version,
      history: b.history,
    };
  });

  const reviews = db.reviews.map((r) => {
    const dest = db.destinations.find((d) => d.id === r.destinationId);
    const author = db.users.find((u) => u.id === r.userId);
    const cover = dest?.images.find((i) => i.isCover) ?? dest?.images[0];
    const reports = db.reviewReports
      .filter((rep) => rep.reviewId === r.id)
      .map((rep) => {
        const reporter = db.users.find((u) => u.id === rep.reporterId);
        return {
          id: rep.id,
          reporterName: reporter?.name ?? 'Traveler',
          reason: rep.reason,
          status: rep.status,
          createdAt: rep.createdAt,
        };
      });
    const verifiedStay = db.bookings.some(
      (b) => b.userId === r.userId && (b.status === 'COMPLETED' || b.status === 'CONFIRMED'),
    );
    return {
      id: r.id,
      destinationId: r.destinationId,
      destinationName: dest?.name ?? 'Unknown destination',
      destinationImage: cover?.url ?? null,
      userId: r.userId,
      authorName: author?.name ?? 'Former traveler',
      authorEmail: author?.email ?? '',
      rating: r.rating,
      comment: r.comment,
      photos: r.photos ?? [],
      helpfulCount: (r.helpfulUserIds ?? []).length,
      verifiedStay,
      status: r.status,
      moderationReason: r.moderationReason,
      reports,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    };
  });

  const users = db.users.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone,
    role: u.role,
    status: u.status,
    emailVerified: Boolean(u.emailVerifiedAt),
    mfaEnabled: u.mfaEnabled,
    lastLoginAt: u.lastLoginAt,
    createdAt: u.createdAt,
  }));

  return {
    currentAdminId: db.currentAdminId,
    mfaVerified: db.mfaVerified,
    destinations,
    providers,
    bookings,
    reviews,
    users,
    auditLogs: db.auditLogs,
  };
}

function ensureCategoryIds(db: SharedDb, names: string[]): string[] {
  const ids: string[] = [];
  for (const raw of names) {
    const name = raw.trim();
    if (!name) continue;
    let cat = db.categories.find((c) => c.name.toLowerCase() === name.toLowerCase());
    if (!cat) {
      const slug = name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      cat = { id: uuid(), name, slug: slug || uuid().slice(0, 8) };
      db.categories.push(cat);
    }
    if (!ids.includes(cat.id)) ids.push(cat.id);
  }
  return ids;
}

const contentStatusSchema = z.enum([
  ContentStatus.DRAFT,
  ContentStatus.IN_REVIEW,
  ContentStatus.PUBLISHED,
  ContentStatus.UNPUBLISHED,
  ContentStatus.ARCHIVED,
]);
const serviceTypeSchema = z.enum([
  ServiceType.HOTEL,
  ServiceType.TOUR_GUIDE,
  ServiceType.TOUR_PACKAGE,
]);
const bookingStatusSchema = z.enum([
  BookingStatus.PENDING,
  BookingStatus.CONFIRMED,
  BookingStatus.REJECTED,
  BookingStatus.CANCELLED,
  BookingStatus.EXPIRED,
  BookingStatus.COMPLETED,
]);
const reviewStatusSchema = z.enum([
  ReviewStatus.PENDING,
  ReviewStatus.PUBLISHED,
  ReviewStatus.HIDDEN,
  ReviewStatus.REMOVED,
]);
const roleSchema = z.enum([Role.TOURIST, Role.CONTENT_EDITOR, Role.ADMIN, Role.SUPER_ADMIN]);
const userStatusSchema = z.enum([
  UserStatus.UNVERIFIED,
  UserStatus.ACTIVE,
  UserStatus.SUSPENDED,
  UserStatus.DELETED,
]);

export function registerAdminRoutes(r: Router, resetDb: () => void) {
  r.get('/admin/state', (ctx) => ok(buildAdminState(ctx.db)));

  r.post('/admin/switch-admin', (ctx) => {
    const { userId } = parse(z.object({ userId: z.string().min(1) }), ctx.body);
    const target = ctx.db.users.find((u) => u.id === userId && u.role !== 'TOURIST');
    if (!target) throw notFound('Admin user not found.');
    ctx.db.currentAdminId = target.id;
    ctx.db.mfaVerified = true;
    return ok(buildAdminState(ctx.db));
  });

  r.post('/admin/mfa/verify', (ctx) => {
    const { code } = parse(
      z.object({ code: z.string().regex(/^\d{6}$/, 'Enter a 6-digit TOTP code') }),
      ctx.body,
    );
    void code;
    const actor = currentAdminOf(ctx.db, ctx.header('x-admin-id'));
    ctx.db.mfaVerified = true;
    addAudit(ctx.db, actor, 'ADMIN_MFA_VERIFIED', 'Session', actor.id, { method: 'TOTP' }, ctx.now);
    return ok(buildAdminState(ctx.db));
  });

  r.post('/admin/mfa/lock', (ctx) => {
    ctx.db.mfaVerified = false;
    return ok(buildAdminState(ctx.db));
  });

  // ── Real Image File Upload (JSON base64 fallback; multipart handled in server.ts) ──
  r.post('/admin/uploads', (ctx) => {
    const b = parse(
      z.object({
        filename: z.string().min(1).max(200),
        mimeType: z.string().min(1),
        dataBase64: z.string().min(1),
      }),
      ctx.body,
    );
    const stripped = b.dataBase64.replace(/^data:[^;]+;base64,/, '');
    const buffer = Buffer.from(stripped, 'base64');
    const saved = saveUploadedImage(ctx.uploadsDir, buffer, b.mimeType, b.filename);
    return created({
      filename: saved.filename,
      url: saved.relativeUrl,
      size: saved.size,
      mimeType: saved.mimeType,
    });
  });

  // ── Destinations ──
  const saveDestinationSchema = z.object({
    id: z.string().optional(),
    slug: z.string().optional(),
    name: z.string().trim().min(1),
    summary: z.string().trim(),
    description: z.string().optional().default(''),
    region: z.string().trim().min(1),
    city: z.string().nullable().optional(),
    latitude: z.number().nullable().optional(),
    longitude: z.number().nullable().optional(),
    status: contentStatusSchema.optional().default('DRAFT'),
    categories: z.array(z.string()).default([]),
    images: z
      .array(
        z.object({
          id: z.string().optional(),
          url: z.string().min(1),
          caption: z.string().nullable().optional(),
          isCover: z.boolean().optional(),
        }),
      )
      .default([]),
    bestSeason: z.string().nullable().optional(),
    entryFeeNote: z.string().nullable().optional(),
    openingHoursNote: z.string().nullable().optional(),
    accessibilityNote: z.string().nullable().optional(),
    advisoryNote: z.string().nullable().optional(),
    elevationMeters: z.number().int().min(-500).max(6000).nullable().optional(),
    climateNote: z.string().nullable().optional(),
    etiquetteNote: z.string().nullable().optional(),
    recommendedDuration: z.string().nullable().optional(),
    lastVerifiedAt: z.string().nullable().optional(),
  });

  r.post('/admin/destinations', (ctx) => {
    const input = parse(saveDestinationSchema, ctx.body);
    const actor = currentAdminOf(ctx.db, ctx.header('x-admin-id'));
    const existing = input.id ? ctx.db.destinations.find((d) => d.id === input.id) : undefined;
    const nowIso = ctx.now.toISOString();
    const slug =
      input.slug?.trim() ||
      input.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') ||
      `dest-${Date.now()}`;
    const images: ImageRecord[] = input.images.map((im, idx) => ({
      id: im.id || `img-${Date.now()}-${idx}`,
      url: normalizeUploadUrl(im.url),
      caption: im.caption ?? null,
      alt: im.caption ?? input.name,
      isCover: im.isCover ?? idx === 0,
    }));
    const categoryIds = ensureCategoryIds(ctx.db, input.categories);

    if (existing) {
      Object.assign(existing, {
        slug,
        name: input.name,
        summary: input.summary,
        description: input.description || existing.description || input.summary,
        region: input.region,
        city: input.city ?? null,
        latitude: input.latitude ?? null,
        longitude: input.longitude ?? null,
        status: input.status,
        categoryIds,
        images,
        bestSeason: input.bestSeason ?? null,
        entryFeeNote: input.entryFeeNote ?? null,
        openingHoursNote: input.openingHoursNote ?? null,
        accessibilityNote: input.accessibilityNote ?? null,
        advisoryNote: input.advisoryNote ?? null,
        elevationMeters: input.elevationMeters ?? null,
        climateNote: input.climateNote ?? null,
        etiquetteNote: input.etiquetteNote ?? null,
        recommendedDuration: input.recommendedDuration ?? null,
        lastVerifiedAt: input.lastVerifiedAt ?? existing.lastVerifiedAt,
        updatedAt: nowIso,
      });
      addAudit(
        ctx.db,
        actor,
        'DESTINATION_UPDATED',
        'Destination',
        existing.slug,
        {
          name: existing.name,
          region: existing.region,
          status: existing.status,
          images: existing.images.length,
        },
        ctx.now,
      );
    } else {
      const createdRow: DestinationRow = {
        id: input.id && !input.id.startsWith('dest-') ? input.id : uuid(),
        slug,
        name: input.name,
        summary: input.summary,
        description: input.description || input.summary,
        region: input.region,
        city: input.city ?? null,
        latitude: input.latitude ?? null,
        longitude: input.longitude ?? null,
        status: input.status,
        categoryIds,
        images,
        attractions: [],
        bestSeason: input.bestSeason ?? null,
        entryFeeNote: input.entryFeeNote ?? null,
        openingHoursNote: input.openingHoursNote ?? null,
        accessibilityNote: input.accessibilityNote ?? null,
        advisoryNote: input.advisoryNote ?? null,
        elevationMeters: input.elevationMeters ?? null,
        climateNote: input.climateNote ?? null,
        etiquetteNote: input.etiquetteNote ?? null,
        recommendedDuration: input.recommendedDuration ?? null,
        lastVerifiedAt: input.lastVerifiedAt ?? null,
        publishedAt: input.status === 'PUBLISHED' ? nowIso : null,
        updatedAt: nowIso,
      };
      ctx.db.destinations.unshift(createdRow);
      addAudit(
        ctx.db,
        actor,
        'DESTINATION_CREATED',
        'Destination',
        createdRow.slug,
        { name: createdRow.name, region: createdRow.region, status: createdRow.status },
        ctx.now,
      );
    }
    return ok(buildAdminState(ctx.db));
  });

  r.patch('/admin/destinations/:id/status', (ctx) => {
    const { status } = parse(z.object({ status: contentStatusSchema }), ctx.body);
    const dest = ctx.db.destinations.find((d) => d.id === ctx.params.id);
    if (!dest) throw notFound('Destination not found.');
    if (status === 'PUBLISHED' && !isPublishReady(dest)) {
      throw invalid('Destination fails the Publish Checklist. Complete all required items first.');
    }
    const actor = currentAdminOf(ctx.db, ctx.header('x-admin-id'));
    const prevStatus = dest.status;
    const nowIso = ctx.now.toISOString();
    dest.status = status;
    if (status === 'PUBLISHED') dest.publishedAt ??= nowIso;
    dest.updatedAt = nowIso;
    addAudit(
      ctx.db,
      actor,
      `DESTINATION_${status}`,
      'Destination',
      dest.slug,
      { from: prevStatus, to: status },
      ctx.now,
    );
    return ok(buildAdminState(ctx.db));
  });

  r.post('/admin/destinations/:id/verify', (ctx) => {
    const dest = ctx.db.destinations.find((d) => d.id === ctx.params.id);
    if (!dest) throw notFound('Destination not found.');
    const actor = currentAdminOf(ctx.db, ctx.header('x-admin-id'));
    const today = ctx.now.toISOString().slice(0, 10);
    dest.lastVerifiedAt = today;
    dest.updatedAt = ctx.now.toISOString();
    addAudit(
      ctx.db,
      actor,
      'DESTINATION_VERIFIED',
      'Destination',
      dest.slug,
      { lastVerifiedAt: today },
      ctx.now,
    );
    return ok(buildAdminState(ctx.db));
  });

  // ── Providers & Services ──
  r.post('/admin/providers/:id/toggle-verify', (ctx) => {
    const provider = ctx.db.providers.find((p) => p.id === ctx.params.id);
    if (!provider) throw notFound('Provider not found.');
    const actor = currentAdminOf(ctx.db, ctx.header('x-admin-id'));
    provider.isVerified = !provider.isVerified;
    provider.verifiedAt = provider.isVerified ? ctx.now.toISOString() : null;
    addAudit(
      ctx.db,
      actor,
      provider.isVerified ? 'PROVIDER_VERIFIED' : 'PROVIDER_UNVERIFIED',
      'Provider',
      provider.name,
      { isVerified: provider.isVerified, region: provider.region },
      ctx.now,
    );
    return ok(buildAdminState(ctx.db));
  });

  r.post('/admin/providers', (ctx) => {
    const input = parse(
      z.object({
        id: z.string().optional(),
        name: z.string().trim().min(1),
        description: z.string().nullable().optional(),
        phone: z.string().nullable().optional(),
        email: z.string().nullable().optional(),
        website: z.string().nullable().optional(),
        region: z.string().trim().min(1),
        address: z.string().nullable().optional(),
        isVerified: z.boolean().optional().default(false),
        status: contentStatusSchema.optional().default('PUBLISHED'),
        primaryType: serviceTypeSchema.optional().default('HOTEL'),
      }),
      ctx.body,
    );
    const actor = currentAdminOf(ctx.db, ctx.header('x-admin-id'));
    const existing = input.id ? ctx.db.providers.find((p) => p.id === input.id) : undefined;
    if (existing) {
      Object.assign(existing, {
        name: input.name,
        description: input.description ?? existing.description,
        phone: input.phone ?? null,
        email: input.email ?? null,
        website: input.website ?? null,
        region: input.region,
        address: input.address ?? null,
        isVerified: input.isVerified,
        status: input.status,
        primaryType: input.primaryType,
      });
      addAudit(
        ctx.db,
        actor,
        'PROVIDER_UPDATED',
        'Provider',
        existing.name,
        { region: existing.region, isVerified: existing.isVerified },
        ctx.now,
      );
    } else {
      const row: ProviderRow = {
        id: input.id && !input.id.startsWith('prov-') ? input.id : uuid(),
        name: input.name,
        description: input.description ?? null,
        phone: input.phone ?? null,
        email: input.email ?? null,
        website: input.website ?? null,
        region: input.region,
        address: input.address ?? null,
        latitude: null,
        longitude: null,
        isVerified: input.isVerified,
        verifiedAt: input.isVerified ? ctx.now.toISOString() : null,
        status: input.status,
        primaryType: input.primaryType,
      };
      ctx.db.providers.unshift(row);
      addAudit(
        ctx.db,
        actor,
        'PROVIDER_CREATED',
        'Provider',
        row.name,
        { region: row.region, isVerified: row.isVerified },
        ctx.now,
      );
    }
    return ok(buildAdminState(ctx.db));
  });

  r.post('/admin/providers/:id/services', (ctx) => {
    const provider = ctx.db.providers.find((p) => p.id === ctx.params.id);
    if (!provider) throw notFound('Provider not found.');
    const input = parse(
      z.object({
        id: z.string().optional(),
        type: serviceTypeSchema,
        name: z.string().trim().min(1),
        description: z.string().trim().min(1),
        priceFromEtb: z.number().nullable().optional(),
        priceToEtb: z.number().nullable().optional(),
        maxGuests: z.number().int().min(1).default(4),
        status: contentStatusSchema.default('PUBLISHED'),
      }),
      ctx.body,
    );
    const actor = currentAdminOf(ctx.db, ctx.header('x-admin-id'));
    const existing = input.id
      ? ctx.db.services.find((s) => s.id === input.id && s.providerId === provider.id)
      : undefined;
    if (existing) {
      Object.assign(existing, {
        type: input.type,
        name: input.name,
        summary: input.description.slice(0, 120),
        description: input.description,
        priceFromEtb: input.priceFromEtb ?? null,
        priceToEtb: input.priceToEtb ?? null,
        maxGuests: input.maxGuests,
        status: input.status,
      });
    } else {
      const details: ServiceRow['details'] =
        input.type === 'HOTEL'
          ? {
              kind: 'HOTEL',
              starRating: 3,
              amenities: ['Wi-Fi'],
              checkInTime: '14:00',
              checkOutTime: '11:00',
            }
          : input.type === 'TOUR_GUIDE'
            ? {
                kind: 'TOUR_GUIDE',
                languages: ['English', 'Amharic'],
                licenseNo: null,
                specialties: ['Culture'],
              }
            : {
                kind: 'TOUR_PACKAGE',
                durationDays: 3,
                inclusions: ['Guide'],
                exclusions: ['Flights'],
                itinerary: [],
              };
      const svc: ServiceRow = {
        id: uuid(),
        providerId: provider.id,
        type: input.type,
        name: input.name,
        summary: input.description.slice(0, 120),
        description: input.description,
        priceFromEtb: input.priceFromEtb ?? null,
        priceToEtb: input.priceToEtb ?? null,
        maxGuests: input.maxGuests,
        status: input.status,
        images: [],
        details,
        cancellationNote:
          'Cancellation terms are agreed with the provider once your request is confirmed.',
      };
      ctx.db.services.push(svc);
    }
    addAudit(
      ctx.db,
      actor,
      'SERVICE_SAVED',
      'Service',
      input.name,
      { providerId: provider.id, type: input.type, status: input.status },
      ctx.now,
    );
    return ok(buildAdminState(ctx.db));
  });

  // ── Bookings ──
  r.post('/admin/bookings/:id/decide', (ctx) => {
    const booking = ctx.db.bookings.find((b) => b.id === ctx.params.id);
    if (!booking) throw notFound('Booking not found.');
    const body = parse(
      z.object({
        toStatus: bookingStatusSchema,
        reason: z.string().optional(),
        shareWithUser: z.boolean().optional(),
        adminNote: z.string().optional(),
      }),
      ctx.body,
    );
    const actor = currentAdminOf(ctx.db, ctx.header('x-admin-id'));
    const prevStatus = booking.status;

    let reason: string | null = body.reason?.trim() || null;
    let adminNote: string | null | undefined =
      body.adminNote !== undefined ? body.adminNote.trim() || null : undefined;
    let noteVisible = body.shareWithUser ?? true;

    if (body.toStatus === 'REJECTED') {
      const parsedReject = parse(rejectBookingSchema, {
        reason: body.reason ?? '',
        shareWithUser: body.shareWithUser ?? true,
      });
      reason = parsedReject.reason;
      adminNote = parsedReject.reason;
      noteVisible = parsedReject.shareWithUser;
    }

    applyBookingTransition(ctx.db, booking, body.toStatus, 'ADMIN', actor.name, ctx.now, {
      reason,
      adminNote,
      noteVisible,
    });
    addAudit(
      ctx.db,
      actor,
      `BOOKING_${body.toStatus}`,
      'Booking',
      booking.code,
      { from: prevStatus, to: body.toStatus, service: booking.serviceSnapshot.name, reason },
      ctx.now,
    );
    return ok(buildAdminState(ctx.db));
  });

  // ── Reviews ──
  r.post('/admin/reviews/:id/moderate', (ctx) => {
    const rv = ctx.db.reviews.find((r) => r.id === ctx.params.id);
    if (!rv) throw notFound('Review not found.');
    const body = parse(
      z.object({ nextStatus: reviewStatusSchema, reason: z.string().optional() }),
      ctx.body,
    );
    const actor = currentAdminOf(ctx.db, ctx.header('x-admin-id'));
    const prevStatus = rv.status;
    rv.status = body.nextStatus;
    if (body.reason !== undefined) rv.moderationReason = body.reason.trim() || null;
    rv.updatedAt = ctx.now.toISOString();

    if (body.nextStatus === 'HIDDEN' || body.nextStatus === 'REMOVED') {
      for (const rep of ctx.db.reviewReports) {
        if (rep.reviewId === rv.id) rep.status = 'RESOLVED';
      }
    }

    const dest = ctx.db.destinations.find((d) => d.id === rv.destinationId);
    if (body.nextStatus === 'PUBLISHED') {
      notify(
        ctx.db,
        rv.userId,
        'REVIEW_MODERATION',
        'Review published',
        `Your review of ${dest?.name ?? 'a destination'} is now visible to travelers.`,
        null,
        ctx.now,
      );
    } else if (body.nextStatus === 'HIDDEN' || body.nextStatus === 'REMOVED') {
      notify(
        ctx.db,
        rv.userId,
        'REVIEW_MODERATION',
        'Review moderated',
        `Your review of ${dest?.name ?? 'a destination'} was ${body.nextStatus.toLowerCase()} by a moderator.`,
        null,
        ctx.now,
      );
    }

    addAudit(
      ctx.db,
      actor,
      `REVIEW_${body.nextStatus}`,
      'Review',
      rv.id,
      {
        destination: dest?.name ?? rv.destinationId,
        from: prevStatus,
        to: body.nextStatus,
        reason: body.reason ?? null,
      },
      ctx.now,
    );
    return ok(buildAdminState(ctx.db));
  });

  r.post('/admin/reviews/:id/dismiss-reports', (ctx) => {
    const rv = ctx.db.reviews.find((r) => r.id === ctx.params.id);
    if (!rv) throw notFound('Review not found.');
    const actor = currentAdminOf(ctx.db, ctx.header('x-admin-id'));
    const reports = ctx.db.reviewReports.filter((rep) => rep.reviewId === rv.id);
    for (const rep of reports) rep.status = 'DISMISSED';
    const dest = ctx.db.destinations.find((d) => d.id === rv.destinationId);
    addAudit(
      ctx.db,
      actor,
      'REVIEW_REPORTS_DISMISSED',
      'Review',
      rv.id,
      { destination: dest?.name ?? rv.destinationId, reportCount: reports.length },
      ctx.now,
    );
    return ok(buildAdminState(ctx.db));
  });

  // ── Users & Roles ──
  r.patch('/admin/users/:id/role', (ctx) => {
    const user = ctx.db.users.find((u) => u.id === ctx.params.id);
    if (!user) throw notFound('User not found.');
    const { role } = parse(z.object({ role: roleSchema }), ctx.body);
    const actor = currentAdminOf(ctx.db, ctx.header('x-admin-id'));
    const prev = user.role;
    user.role = role;
    addAudit(
      ctx.db,
      actor,
      'USER_ROLE_CHANGED',
      'User',
      user.email,
      { from: prev, to: role },
      ctx.now,
    );
    return ok(buildAdminState(ctx.db));
  });

  r.patch('/admin/users/:id/status', (ctx) => {
    const user = ctx.db.users.find((u) => u.id === ctx.params.id);
    if (!user) throw notFound('User not found.');
    const { status } = parse(z.object({ status: userStatusSchema }), ctx.body);
    const actor = currentAdminOf(ctx.db, ctx.header('x-admin-id'));
    const prev = user.status;
    user.status = status;
    if (status === 'ACTIVE' && !user.emailVerifiedAt) {
      user.emailVerifiedAt = ctx.now.toISOString();
    }
    if (status === 'SUSPENDED') {
      for (const s of ctx.db.sessions) if (s.userId === user.id) s.revokedAt ??= ctx.now.getTime();
    }
    const action =
      prev === 'UNVERIFIED' && status === 'ACTIVE' ? 'USER_VERIFIED' : `USER_STATUS_${status}`;
    addAudit(ctx.db, actor, action, 'User', user.email, { from: prev, to: status }, ctx.now);
    return ok(buildAdminState(ctx.db));
  });

  r.post('/admin/users/:id/toggle-mfa', (ctx) => {
    const user = ctx.db.users.find((u) => u.id === ctx.params.id);
    if (!user) throw notFound('User not found.');
    const actor = currentAdminOf(ctx.db, ctx.header('x-admin-id'));
    user.mfaEnabled = !user.mfaEnabled;
    addAudit(
      ctx.db,
      actor,
      user.mfaEnabled ? 'USER_MFA_ENABLED' : 'USER_MFA_RESET',
      'User',
      user.email,
      { mfaEnabled: user.mfaEnabled },
      ctx.now,
    );
    return ok(buildAdminState(ctx.db));
  });

  r.post('/admin/users/invite', (ctx) => {
    const input = parse(
      z.object({
        name: z.string().trim().min(1),
        email: z.string().trim().toLowerCase().email(),
        role: roleSchema,
      }),
      ctx.body,
    );
    if (ctx.db.users.some((u) => u.email.toLowerCase() === input.email && u.status !== 'DELETED')) {
      throw conflict(ErrorCode.EMAIL_ALREADY_REGISTERED, 'A user with this email already exists.');
    }
    const actor = currentAdminOf(ctx.db, ctx.header('x-admin-id'));
    const newUser: UserRow = {
      id: uuid(),
      name: input.name,
      email: input.email,
      passwordHash: mockHash('Password123!'),
      phone: null,
      imageUrl: null,
      role: input.role,
      status: 'UNVERIFIED',
      emailVerifiedAt: null,
      pendingEmail: null,
      verifyCode: '123456',
      resetCode: null,
      failedLogins: 0,
      lockedUntil: null,
      promotions: false,
      mfaEnabled: input.role !== 'TOURIST',
      lastLoginAt: null,
      createdAt: ctx.now.toISOString(),
    };
    ctx.db.users.unshift(newUser);
    addAudit(
      ctx.db,
      actor,
      'USER_INVITED',
      'User',
      newUser.email,
      { role: newUser.role, mfaRequired: newUser.role !== 'TOURIST' },
      ctx.now,
    );
    return created(buildAdminState(ctx.db));
  });

  r.post('/admin/reset', (ctx) => {
    resetDb();
    return ok(buildAdminState(ctx.db));
  });
}
