import { ErrorCode } from '@nu/shared';
import { uuid } from '../../lib/uuid';
import { randomToken } from './crypto';
import { ACCESS_TTL_MS, REFRESH_TTL_MS } from './constants';
import type { Db, SessionRow, UserRow } from './db';
import { HttpError, unauthenticated } from './errors';

export function issueSession(
  db: Db,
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
  return {
    accessToken: accessTokenFor(user.id, now),
    refreshToken: `mock_rt.${session.id}.${session.nonce}`,
  };
}
export const accessTokenFor = (userId: string, now: Date) =>
  `mock_at.${userId}.${now.getTime() + ACCESS_TTL_MS}`;

export function verifyAccess(db: Db, token: string | undefined, now: Date): string {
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

/** Rotates a refresh token. Reuse of an old token revokes the whole session family (FR-AUTH-03). */
export function rotate(
  db: Db,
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
