import { ErrorCode } from '@nu/shared';
import type { z } from 'zod';
import { uuid } from '../../lib/uuid';
import type { Db, NotificationRow } from './db';
import { HttpError, invalid } from './errors';
import type { Ctx } from './router';

/** Parses with a Zod schema and maps failures to the stable 400 VALIDATION_FAILED contract. */
export function parse<T extends z.ZodTypeAny>(schema: T, data: unknown): z.infer<T> {
  const r = schema.safeParse(data ?? {});
  if (r.success) return r.data;
  throw invalid(
    'Some fields need your attention.',
    r.error.issues.map((i) => ({ field: i.path.join('.') || undefined, issue: i.message })),
  );
}

export function notify(
  db: Db,
  userId: string,
  type: NotificationRow['type'],
  title: string,
  body: string,
  data: NotificationRow['data'],
  now: Date,
): NotificationRow {
  const n: NotificationRow = {
    id: uuid(),
    userId,
    type,
    title,
    body,
    data,
    readAt: null,
    createdAt: now.toISOString(),
  };
  db.notifications.unshift(n);
  return n;
}

/** Sliding-window rate limit (SEC-05). */
export function rateLimit(ctx: Ctx, key: string, limit: number, windowMs: number): void {
  const nowMs = ctx.now.getTime();
  const hits = (ctx.db.rateHits[key] ?? []).filter((t) => nowMs - t < windowMs);
  if (hits.length >= limit) {
    ctx.db.rateHits[key] = hits;
    throw new HttpError(
      429,
      ErrorCode.RATE_LIMITED,
      'Too many attempts. Please wait a bit and try again.',
    );
  }
  hits.push(nowMs);
  ctx.db.rateHits[key] = hits;
}

export function pageOf<T>(
  all: T[],
  query: Record<string, string>,
  defaultLimit = 20,
  maxLimit = 50,
): { items: T[]; nextCursor: string | null; total: number } {
  const limitRaw = query.limit ? Number(query.limit) : defaultLimit;
  if (!Number.isInteger(limitRaw) || limitRaw < 1)
    throw invalid('limit must be a positive integer.', [{ field: 'limit', issue: 'Invalid' }]);
  const limit = Math.min(limitRaw, maxLimit);
  const offset = query.cursor?.startsWith('o:') ? Number(query.cursor.slice(2)) : 0;
  if (!Number.isFinite(offset) || offset < 0)
    throw invalid('Invalid cursor.', [{ field: 'cursor', issue: 'Invalid' }]);
  const items = all.slice(offset, offset + limit);
  return {
    items,
    nextCursor: offset + limit < all.length ? `o:${offset + limit}` : null,
    total: all.length,
  };
}
