import crypto from 'crypto';
import {
  canTransition,
  ErrorCode,
  LIMITS,
  type BookingActor,
  type BookingStatus,
} from '@nu/shared';
import type { z } from 'zod';
import type {
  AuditLogRow,
  BookingRow,
  NotificationRow,
  SessionRow,
  SharedDb,
  UserRow,
} from './types';

export const MOCK_VERIFICATION_CODE = '123456';
export const ACCESS_TTL_MS = 15 * 60 * 1000;
export const REFRESH_TTL_MS = 30 * 24 * 3600 * 1000;

export function uuid(): string {
  return crypto.randomUUID();
}

export function mkId(prefix: string, n: number): string {
  return `${prefix}000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
}

export function mockHash(password: string): string {
  let h = 5381;
  for (let i = 0; i < password.length; i++) h = ((h << 5) + h + password.charCodeAt(i)) | 0;
  return `mock$${(h >>> 0).toString(36)}$${password.length}`;
}

export function randomToken(len = 16): string {
  return crypto.randomBytes(len).toString('hex');
}

export function todayEat(now: Date = new Date()): string {
  const shifted = new Date(now.getTime() + 3 * 3600_000);
  return shifted.toISOString().slice(0, 10);
}

export function addDays(ymd: string, days: number): string {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y!, m! - 1, d! + days));
  return dt.toISOString().slice(0, 10);
}

export function addMonths(ymd: string, months: number): string {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y!, m! - 1 + months, d!));
  return dt.toISOString().slice(0, 10);
}

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function normalizeText(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\u1200-\u137f\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [
    i,
    ...Array<number>(b.length).fill(0),
  ]);
  for (let j = 1; j <= b.length; j++) dp[0]![j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i]![j] = Math.min(dp[i - 1]![j]! + 1, dp[i]![j - 1]! + 1, dp[i - 1]![j - 1]! + cost);
    }
  }
  return dp[a.length]![b.length]!;
}

export function searchScore(
  haystackParts: { text: string; weight: number }[],
  query: string,
): number {
  const tokens = normalizeText(query).split(' ').filter(Boolean);
  if (tokens.length === 0) return 1;
  let total = 0;
  for (const token of tokens) {
    let best = 0;
    for (const part of haystackParts) {
      const text = normalizeText(part.text);
      if (text.includes(token)) {
        best = Math.max(best, part.weight * 3);
        continue;
      }
      const maxDist = token.length > 6 ? 2 : token.length > 3 ? 1 : 0;
      if (maxDist === 0) continue;
      for (const word of text.split(' ')) {
        if (
          Math.abs(word.length - token.length) <= maxDist &&
          levenshtein(word, token) <= maxDist
        ) {
          best = Math.max(best, part.weight * 2);
        }
      }
    }
    if (best === 0) return 0;
    total += best;
  }
  return total;
}

export class HttpError extends Error {
  constructor(
    public status: number,
    public code: ErrorCode,
    message: string,
    public details?: { field?: string; issue: string }[],
  ) {
    super(message);
  }
}

export const notFound = (message = 'We could not find that.') =>
  new HttpError(404, ErrorCode.NOT_FOUND, message);
export const forbidden = (message = 'You do not have permission to do that.') =>
  new HttpError(403, ErrorCode.FORBIDDEN, message);
export const unauthenticated = (message = 'Please log in to continue.') =>
  new HttpError(401, ErrorCode.UNAUTHENTICATED, message);
export const conflict = (code: ErrorCode, message: string) => new HttpError(409, code, message);
export const invalid = (message: string, details?: { field?: string; issue: string }[]) =>
  new HttpError(400, ErrorCode.VALIDATION_FAILED, message, details);
export const unprocessable = (
  code: ErrorCode,
  message: string,
  details?: { field?: string; issue: string }[],
) => new HttpError(422, code, message, details);

export function parse<T extends z.ZodTypeAny>(schema: T, data: unknown): z.infer<T> {
  const r = schema.safeParse(data ?? {});
  if (r.success) return r.data;
  throw invalid(
    'Some fields need your attention.',
    r.error.issues.map((i) => ({ field: i.path.join('.') || undefined, issue: i.message })),
  );
}

export function notify(
  db: SharedDb,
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

export function addAudit(
  db: SharedDb,
  actor: UserRow,
  action: string,
  entityType: AuditLogRow['entityType'],
  entityId: string,
  summary: Record<string, unknown>,
  now: Date,
  ip = '127.0.0.1',
): AuditLogRow {
  const row: AuditLogRow = {
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    actorId: actor.id,
    actorName: actor.name,
    actorEmail: actor.email,
    action,
    entityType,
    entityId,
    summary,
    ip,
    createdAt: now.toISOString(),
  };
  db.auditLogs.unshift(row);
  return row;
}

export function currentAdminOf(db: SharedDb, headerAdminId?: string): UserRow {
  const targetId = headerAdminId || db.currentAdminId;
  return (
    db.users.find((u) => u.id === targetId && u.role !== 'TOURIST') ??
    db.users.find((u) => u.role === 'SUPER_ADMIN') ??
    db.users.find((u) => u.role !== 'TOURIST') ??
    db.users[0]!
  );
}

export function rateLimit(
  db: SharedDb,
  now: Date,
  key: string,
  limit: number,
  windowMs: number,
): void {
  const t = now.getTime();
  const hits = (db.rateHits[key] ?? []).filter((x) => t - x < windowMs);
  if (hits.length >= limit) {
    throw new HttpError(
      429,
      ErrorCode.RATE_LIMITED,
      'Too many attempts. Please wait a moment and try again.',
    );
  }
  hits.push(t);
  db.rateHits[key] = hits;
}

export function pageOf<T>(all: T[], query: Record<string, string>) {
  const rawLimit = query.limit ? Number(query.limit) : LIMITS.PAGE_SIZE_DEFAULT;
  const limit = Number.isFinite(rawLimit)
    ? Math.max(1, Math.min(LIMITS.PAGE_SIZE_MAX, Math.floor(rawLimit)))
    : LIMITS.PAGE_SIZE_DEFAULT;
  const offset = query.cursor ? Math.max(0, Number(query.cursor) || 0) : 0;
  const items = all.slice(offset, offset + limit);
  const nextCursor = offset + limit < all.length ? String(offset + limit) : null;
  return { items, nextCursor, total: all.length };
}

export function accessTokenFor(userId: string, now: Date): string {
  return `mock_at.${userId}.${now.getTime() + ACCESS_TTL_MS}`;
}

export function issueSession(
  db: SharedDb,
  user: UserRow,
  now: Date,
  familyId?: string,
): { accessToken: string; refreshToken: string } {
  const session: SessionRow = {
    id: uuid(),
    userId: user.id,
    familyId: familyId ?? uuid(),
    nonce: randomToken(),
    expiresAt: now.getTime() + REFRESH_TTL_MS,
    revokedAt: null,
  };
  db.sessions.push(session);
  user.lastLoginAt = now.toISOString();
  return {
    accessToken: accessTokenFor(user.id, now),
    refreshToken: `mock_rt.${session.id}.${session.nonce}`,
  };
}

export function verifyAccess(db: SharedDb, token: string | undefined, now: Date): string {
  if (!token) throw unauthenticated();
  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== 'mock_at') throw unauthenticated();
  if (Number(parts[2]) < now.getTime())
    throw new HttpError(401, ErrorCode.TOKEN_EXPIRED, 'Your session expired.');
  const user = db.users.find((u) => u.id === parts[1]);
  if (!user || user.status === 'DELETED' || user.status === 'SUSPENDED') throw unauthenticated();
  return user.id;
}

export function bearer(header: string | undefined): string | undefined {
  return header?.startsWith('Bearer ') ? header.slice(7) : undefined;
}

export function rotate(
  db: SharedDb,
  refreshToken: string,
  now: Date,
): { user: UserRow; accessToken: string; refreshToken: string } {
  const [prefix, sessionId, nonce] = refreshToken.split('.');
  const session = prefix === 'mock_rt' ? db.sessions.find((s) => s.id === sessionId) : undefined;
  if (!session) throw unauthenticated();
  if (session.revokedAt || session.nonce !== nonce) {
    for (const s of db.sessions) if (s.familyId === session.familyId) s.revokedAt ??= now.getTime();
    throw unauthenticated('Please log in again.');
  }
  if (session.expiresAt < now.getTime()) throw unauthenticated('Please log in again.');
  const user = db.users.find((u) => u.id === session.userId);
  if (!user || user.status === 'DELETED' || user.status === 'SUSPENDED') throw unauthenticated();
  session.nonce = randomToken();
  return {
    user,
    accessToken: accessTokenFor(user.id, now),
    refreshToken: `mock_rt.${session.id}.${session.nonce}`,
  };
}

const BOOKING_COPY: Record<BookingStatus, (name: string) => [string, string]> = {
  PENDING: (n) => [
    'Request received',
    `Your request for ${n} is pending review. Nothing is reserved yet and no payment is needed.`,
  ],
  CONFIRMED: (n) => ['Booking confirmed', `Your request for ${n} was confirmed.`],
  REJECTED: (n) => ['Request declined', `Your request for ${n} was declined.`],
  CANCELLED: (n) => ['Request cancelled', `Your request for ${n} was cancelled.`],
  EXPIRED: (n) => [
    'Request expired',
    `Your request for ${n} did not receive a decision in time. You can send a new request.`,
  ],
  COMPLETED: (n) => [
    'Booking completed',
    `Your booking for ${n} is complete. You can now leave a review of the destination.`,
  ],
};

export function applyBookingTransition(
  db: SharedDb,
  booking: BookingRow,
  to: BookingStatus,
  actor: BookingActor,
  actorName: string,
  now: Date,
  opts: { reason?: string | null; adminNote?: string | null; noteVisible?: boolean } = {},
): void {
  if (!canTransition(booking.status, to, actor)) {
    throw conflict(
      ErrorCode.BOOKING_INVALID_TRANSITION,
      'This request can no longer be changed that way.',
    );
  }
  const from = booking.status;
  booking.status = to;
  booking.version += 1;
  if (actor === 'ADMIN') booking.decidedAt = now.toISOString();
  booking.history.push({
    id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    fromStatus: from,
    toStatus: to,
    actor,
    actorName,
    reason: opts.reason ?? null,
    createdAt: now.toISOString(),
  });
  if (opts.adminNote !== undefined) {
    booking.adminNote = opts.adminNote;
    booking.adminNoteVisibleToUser = opts.noteVisible ?? true;
  }
  const [title, body] = BOOKING_COPY[to](booking.serviceSnapshot.name);
  notify(db, booking.userId, 'BOOKING_STATUS', title, body, { bookingId: booking.id }, now);
}

export function sweepBookings(db: SharedDb, now: Date): void {
  const today = todayEat(now);
  for (const b of db.bookings) {
    if (b.status === 'PENDING' && new Date(b.expiresAt).getTime() < now.getTime()) {
      applyBookingTransition(db, b, 'EXPIRED', 'SYSTEM', 'System Expiry Job', now);
    } else if (b.status === 'CONFIRMED' && (b.endDate ?? b.startDate) < addDays(today, 0)) {
      applyBookingTransition(db, b, 'COMPLETED', 'SYSTEM', 'System Completion Job', now);
    }
  }
}

export interface MockRequest {
  method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  path: string;
  query?: Record<string, string | number | boolean | undefined | null>;
  body?: unknown;
  headers?: Record<string, string>;
  origin?: string;
}

export interface MockResponse {
  status: number;
  body: unknown;
}

export interface Ctx {
  req: MockRequest;
  params: Record<string, string>;
  query: Record<string, string>;
  body: unknown;
  db: SharedDb;
  now: Date;
  origin: string;
  uploadsDir: string;
  userId(): string;
  optionalUserId(): string | null;
  header(name: string): string | undefined;
}

export type Handler = (ctx: Ctx) => MockResponse | unknown;

interface Route {
  method: string;
  path: string;
  regex: RegExp;
  keys: string[];
  handler: Handler;
}

export class Router {
  readonly routes: Route[] = [];
  private add(method: string, path: string, handler: Handler) {
    const keys: string[] = [];
    const regex = new RegExp(
      '^' + path.replace(/:([A-Za-z]+)/g, (_m, k: string) => (keys.push(k), '([^/]+)')) + '/?$',
    );
    this.routes.push({ method, path, regex, keys, handler });
  }
  get = (p: string, h: Handler) => this.add('GET', p, h);
  post = (p: string, h: Handler) => this.add('POST', p, h);
  patch = (p: string, h: Handler) => this.add('PATCH', p, h);
  put = (p: string, h: Handler) => this.add('PUT', p, h);
  delete = (p: string, h: Handler) => this.add('DELETE', p, h);

  match(method: string, path: string): { handler: Handler; params: Record<string, string> } | null {
    for (const r of this.routes) {
      if (r.method !== method) continue;
      const m = r.regex.exec(path);
      if (!m) continue;
      const params: Record<string, string> = {};
      r.keys.forEach((k, i) => (params[k] = decodeURIComponent(m[i + 1]!)));
      return { handler: r.handler, params };
    }
    return null;
  }
}

export const ok = (body: unknown): MockResponse => ({ status: 200, body });
export const created = (body: unknown): MockResponse => ({ status: 201, body });
export const noContent = (): MockResponse => ({ status: 204, body: null });
export const isResponse = (v: unknown): v is MockResponse =>
  typeof v === 'object' && v !== null && 'status' in v && 'body' in v;
