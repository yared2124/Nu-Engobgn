import { ErrorCode, LIMITS, createReviewSchema } from '@nu/shared';
import { z } from 'zod';
import { uuid } from '../../../lib/uuid';
import type { DestinationRow } from '../db';
import { HttpError, conflict, forbidden, invalid, notFound } from '../errors';
import { haversineKm } from '../geo';
import { ratingStats, toDetail, toReview, toSummary } from '../mappers';
import { created, noContent, ok, type Ctx, type Router } from '../router';
import { searchScore } from '../search';
import { pageOf, parse, rateLimit } from '../util';

const SORTS = ['relevance', 'name', 'rating', 'newest', 'distance'] as const;

function published(ctx: Ctx, id: string): DestinationRow {
  const d = ctx.db.destinations.find((x) => x.id === id && x.status === 'PUBLISHED');
  if (!d) throw notFound('That destination is not available.');
  return d;
}

export function catalogRoutes(r: Router) {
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
    if (!SORTS.includes(sort as (typeof SORTS)[number]))
      throw invalid('Unknown sort option.', [
        { field: 'sort', issue: `Use one of: ${SORTS.join(', ')}` },
      ]);
    const lat = q.lat !== undefined ? Number(q.lat) : undefined;
    const lng = q.lng !== undefined ? Number(q.lng) : undefined;
    if (
      (q.lat !== undefined || q.lng !== undefined) &&
      (!Number.isFinite(lat) || !Number.isFinite(lng))
    )
      throw invalid('lat and lng must both be numbers.');
    if (sort === 'distance' && (lat === undefined || lng === undefined))
      throw invalid('Sorting by distance needs your location.', [
        { field: 'lat', issue: 'Required for distance' },
      ]);
    const minRating = q.minRating ? Number(q.minRating) : 0;
    if (!Number.isFinite(minRating) || minRating < 0 || minRating > 5)
      throw invalid('minRating must be between 0 and 5.', [
        { field: 'minRating', issue: 'Invalid' },
      ]);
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

  // Must be registered before /destinations/:id
  r.get('/destinations/slug/:slug', (ctx) => {
    const d = ctx.db.destinations.find(
      (x) => x.slug === ctx.params.slug && x.status === 'PUBLISHED',
    );
    if (!d) throw notFound('That destination is not available.');
    return ok(toDetail(ctx.db, d, ctx.optionalUserId()));
  });
  r.get('/destinations/:id', (ctx) =>
    ok(toDetail(ctx.db, published(ctx, ctx.params.id!), ctx.optionalUserId())),
  );
  r.get('/destinations/:id/attractions', (ctx) => ok(published(ctx, ctx.params.id!).attractions));

  r.get('/destinations/:id/nearby', (ctx) => {
    const d = published(ctx, ctx.params.id!);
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

  // ---------- Favorites (FR-FAV-*) ----------
  r.get('/users/me/favorites', (ctx) => {
    const uid = ctx.userId();
    const items = ctx.db.favorites
      .filter((f) => f.userId === uid)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((f) =>
        ctx.db.destinations.find((d) => d.id === f.destinationId && d.status === 'PUBLISHED'),
      ) // unpublished are hidden but kept
      .filter((d): d is DestinationRow => !!d)
      .map((d) => toSummary(ctx.db, d, uid));
    return ok(pageOf(items, ctx.query));
  });
  r.put('/users/me/favorites/:destinationId', (ctx) => {
    const uid = ctx.userId();
    const d = published(ctx, ctx.params.destinationId!);
    if (!ctx.db.favorites.some((f) => f.userId === uid && f.destinationId === d.id)) {
      ctx.db.favorites.push({ userId: uid, destinationId: d.id, createdAt: ctx.now.toISOString() });
    }
    return noContent(); // idempotent
  });
  r.delete('/users/me/favorites/:destinationId', (ctx) => {
    const uid = ctx.userId();
    ctx.db.favorites = ctx.db.favorites.filter(
      (f) => !(f.userId === uid && f.destinationId === ctx.params.destinationId),
    );
    return noContent();
  });

  // ---------- Reviews (FR-REV-*) ----------
  r.get('/destinations/:id/reviews', (ctx) => {
    const d = published(ctx, ctx.params.id!);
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
    if (!user.emailVerifiedAt)
      throw new HttpError(
        403,
        ErrorCode.EMAIL_NOT_VERIFIED,
        'Verify your email to write a review.',
      );
    const d = published(ctx, ctx.params.id!);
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
    rateLimit(ctx, `review:${uid}`, 5, 3600_000); // FR-REV-06
    const now = ctx.now.toISOString();
    const row = {
      id: uuid(),
      userId: uid,
      destinationId: d.id,
      rating: b.rating,
      comment: b.comment || null,
      photos: b.photos ?? [],
      helpfulUserIds: [],
      status: 'PENDING' as const,
      createdAt: now,
      updatedAt: now,
    };
    ctx.db.reviews.push(row); // pre-moderation (decision D-6)
    return created(toReview(ctx.db, row, uid));
  });

  const ownReview = (ctx: Ctx) => {
    const uid = ctx.userId();
    const rv = ctx.db.reviews.find(
      (x) => x.id === ctx.params.id && x.userId === uid && x.status !== 'REMOVED',
    );
    if (!rv) throw notFound('We could not find that review.'); // 404 for others' reviews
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
    if (rv.status === 'PUBLISHED') rv.status = 'PENDING'; // an edit returns to moderation (FR-REV-03)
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
  void haversineKm;
}
