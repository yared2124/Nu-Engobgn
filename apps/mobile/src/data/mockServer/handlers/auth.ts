import { ErrorCode, LIMITS, googleAuthSchema, loginSchema, registerSchema } from '@nu/shared';
import { z } from 'zod';
import { uuid } from '../../../lib/uuid';
import { MOCK_VERIFICATION_CODE } from '../constants';
import { mockHash } from '../crypto';
import type { UserRow } from '../db';
import { HttpError, conflict, forbidden, unauthenticated } from '../errors';
import { toUser } from '../mappers';
import { created, noContent, ok, type Router } from '../router';
import { bearer, issueSession, rotate } from '../tokens';
import { parse, rateLimit } from '../util';

export function authRoutes(r: Router) {
  r.post('/auth/register', (ctx) => {
    const body = parse(registerSchema, ctx.body);
    rateLimit(ctx, 'register', 20, 3600_000);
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
    rateLimit(ctx, 'google-auth', 30, 3600_000);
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
    rateLimit(ctx, `verify:${user.id}`, 10, 3600_000);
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
    rateLimit(ctx, `resend:${user.id}`, 3, 3600_000);
    if (user.emailVerifiedAt && !user.pendingEmail) return ok({ sent: false });
    user.verifyCode = MOCK_VERIFICATION_CODE;
    return ok({ sent: true });
  });

  // Never reveals whether the email exists (FR-AUTH-06).
  r.post('/auth/forgot-password', (ctx) => {
    const { email } = parse(z.object({ email: z.string().trim().toLowerCase().email() }), ctx.body);
    rateLimit(ctx, 'forgot', 10, 3600_000);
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
    for (const s of ctx.db.sessions) if (s.userId === user.id) s.revokedAt ??= ctx.now.getTime(); // reset revokes all sessions
    return ok({ ok: true });
  });

  void bearer;
  void unauthenticated;
}
