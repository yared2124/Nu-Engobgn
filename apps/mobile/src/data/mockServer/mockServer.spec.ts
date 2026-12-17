import { addDays, todayEat } from '../../lib/dates';
import { createMockServer, memoryStorage, type MockResponse } from './index';

// Jest/Vitest globals. These tests pin the behaviour the real API must reproduce (SRS section 15.2).
let now = new Date('2026-11-27T10:00:00.000Z');
let server = createMockServer({ storage: memoryStorage(), clock: () => now });

beforeEach(() => {
  now = new Date('2026-11-27T10:00:00.000Z');
  server = createMockServer({ storage: memoryStorage(), clock: () => now });
});

type Body = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
async function call(
  method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE',
  path: string,
  o: { body?: unknown; token?: string; query?: Record<string, string | number>; key?: string } = {},
): Promise<MockResponse & { body: Body }> {
  const res = await server.handle({
    method,
    path,
    body: o.body,
    query: o.query,
    headers: {
      ...(o.token ? { Authorization: `Bearer ${o.token}` } : {}),
      ...(o.key ? { 'Idempotency-Key': o.key } : {}),
    },
  });
  return res as MockResponse & { body: Body };
}
async function login(email = 'demo@nuengobgn.test', password = 'Password123!') {
  const r = await call('POST', '/auth/login', { body: { email, password } });
  expect(r.status).toBe(200);
  return r.body as { user: Body; accessToken: string; refreshToken: string };
}
async function registerUser(email: string) {
  const r = await call('POST', '/auth/register', {
    body: { name: 'Test User', email, password: 'LongEnough1!', acceptedTerms: true },
  });
  expect(r.status).toBe(201);
  return r.body as { user: Body; accessToken: string; refreshToken: string };
}
const D = (n: number) => `d1000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const S = (n: number) => `e1000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const today = () => todayEat(now);

describe('catalog', () => {
  it('lets guests browse only published destinations', async () => {
    const r = await call('GET', '/destinations', { query: { limit: 50 } });
    expect(r.status).toBe(200);
    expect(r.body.total).toBe(10);
    expect(r.body.items.some((d: Body) => d.slug === 'sof-omar-caves')).toBe(false);
    expect((await call('GET', `/destinations/${D(11)}`)).status).toBe(404);
    expect((await call('GET', '/destinations/slug/sof-omar-caves')).status).toBe(404);
  });
  it('finds Lalibela even when misspelled', async () => {
    const r = await call('GET', '/destinations', { query: { q: 'Lalibella' } });
    expect(r.body.items[0].name).toContain('Lalibela');
  });
  it('filters by category and rejects unknown sort fields', async () => {
    const r = await call('GET', '/destinations', { query: { category: 'lakes' } });
    expect(r.body.items.map((d: Body) => d.slug).sort()).toEqual([
      'lake-langano',
      'lake-tana-and-blue-nile-falls',
    ]);
    expect((await call('GET', '/destinations', { query: { sort: 'password' } })).status).toBe(400);
    expect((await call('GET', '/destinations', { query: { sort: 'distance' } })).status).toBe(400);
  });
  it('sorts by distance and paginates with a cursor', async () => {
    const r = await call('GET', '/destinations', {
      query: { sort: 'distance', lat: 12.0317, lng: 39.0473, limit: 3 },
    });
    expect(r.body.items[0].name).toContain('Lalibela');
    expect(r.body.nextCursor).toBeTruthy();
    const p2 = await call('GET', '/destinations', {
      query: { sort: 'distance', lat: 12.0317, lng: 39.0473, limit: 3, cursor: r.body.nextCursor },
    });
    expect(p2.body.items).toHaveLength(3);
  });
});

describe('auth', () => {
  it('rejects duplicate emails and wrong passwords, and locks after repeated failures', async () => {
    expect(
      (
        await call('POST', '/auth/register', {
          body: {
            name: 'X',
            email: 'demo@nuengobgn.test',
            password: 'LongEnough1!',
            acceptedTerms: true,
          },
        })
      ).status,
    ).toBe(409);
    for (let i = 0; i < 5; i++)
      expect(
        (
          await call('POST', '/auth/login', {
            body: { email: 'demo@nuengobgn.test', password: 'wrong-password' },
          })
        ).body.error.code,
      ).toBe('INVALID_CREDENTIALS');
    expect(
      (
        await call('POST', '/auth/login', {
          body: { email: 'demo@nuengobgn.test', password: 'Password123!' },
        })
      ).status,
    ).toBe(429);
  });
  it('protects private endpoints and expires access tokens', async () => {
    expect((await call('GET', '/users/me')).status).toBe(401);
    const { accessToken } = await login();
    expect((await call('GET', '/users/me', { token: accessToken })).status).toBe(200);
    const withPhoto = await call('PATCH', '/users/me', {
      token: accessToken,
      body: { imageUrl: 'file:///tmp/avatar.jpg' },
    });
    expect(withPhoto.status).toBe(200);
    expect(withPhoto.body.imageUrl).toBe('file:///tmp/avatar.jpg');
    const cleared = await call('PATCH', '/users/me', {
      token: accessToken,
      body: { imageUrl: null },
    });
    expect(cleared.status).toBe(200);
    expect(cleared.body.imageUrl).toBeNull();
    now = new Date(now.getTime() + 16 * 60_000);
    const r = await call('GET', '/users/me', { token: accessToken });
    expect(r.status).toBe(401);
    expect(r.body.error.code).toBe('TOKEN_EXPIRED');
  });
  it('rotates refresh tokens and revokes the family on reuse', async () => {
    const a = await login();
    const r1 = await call('POST', '/auth/refresh', { body: { refreshToken: a.refreshToken } });
    expect(r1.status).toBe(200);
    const reuse = await call('POST', '/auth/refresh', { body: { refreshToken: a.refreshToken } });
    expect(reuse.status).toBe(401);
    expect(
      (await call('POST', '/auth/refresh', { body: { refreshToken: r1.body.refreshToken } }))
        .status,
    ).toBe(401); // family revoked
  });
  it('logs out by revoking the session', async () => {
    const a = await login();
    await call('POST', '/auth/logout', { body: { refreshToken: a.refreshToken } });
    expect(
      (await call('POST', '/auth/refresh', { body: { refreshToken: a.refreshToken } })).status,
    ).toBe(401);
  });
  it('registers and signs in with Google, marking email verified', async () => {
    const created = await call('POST', '/auth/google', {
      body: {
        idToken: 'tok-1',
        email: 'Selam@gmail.com',
        name: 'Selam Bekele',
        imageUrl: 'https://example.com/a.jpg',
      },
    });
    expect(created.status).toBe(201);
    expect(created.body.user.email).toBe('selam@gmail.com');
    expect(created.body.user.emailVerified).toBe(true);
    expect(created.body.user.imageUrl).toBe('https://example.com/a.jpg');
    expect((await call('GET', '/users/me', { token: created.body.accessToken })).status).toBe(200);

    const again = await call('POST', '/auth/google', {
      body: { idToken: 'tok-2', email: 'selam@gmail.com', name: 'Selam Bekele' },
    });
    expect(again.status).toBe(200);
    expect(again.body.user.id).toBe(created.body.user.id);

    const unverified = await registerUser('unverified@gmail.com');
    expect(unverified.user.emailVerified).toBe(false);
    const linked = await call('POST', '/auth/google', {
      body: { idToken: 'tok-3', email: 'unverified@gmail.com', name: 'Test User' },
    });
    expect(linked.status).toBe(200);
    expect(linked.body.user.id).toBe(unverified.user.id);
    expect(linked.body.user.emailVerified).toBe(true);
  });
  it('requires verified email for reviews and bookings, then allows them after verifying', async () => {
    const u = await registerUser('fresh@example.test');
    expect(u.user.emailVerified).toBe(false);
    const rev = await call('POST', `/destinations/${D(1)}/reviews`, {
      token: u.accessToken,
      body: { rating: 5 },
    });
    expect(rev.status).toBe(403);
    expect(rev.body.error.code).toBe('EMAIL_NOT_VERIFIED');
    expect(
      (await call('POST', '/auth/verify-email', { token: u.accessToken, body: { code: '000000' } }))
        .status,
    ).toBe(400);
    expect(
      (await call('POST', '/auth/verify-email', { token: u.accessToken, body: { code: '123456' } }))
        .status,
    ).toBe(200);
    expect(
      (
        await call('POST', `/destinations/${D(1)}/reviews`, {
          token: u.accessToken,
          body: { rating: 5, comment: 'Great' },
        })
      ).status,
    ).toBe(201);
  });
  it('resets a password and revokes existing sessions', async () => {
    const a = await login();
    expect(
      (await call('POST', '/auth/forgot-password', { body: { email: 'nobody@example.test' } }))
        .status,
    ).toBe(200); // no enumeration
    await call('POST', '/auth/forgot-password', { body: { email: 'demo@nuengobgn.test' } });
    expect(
      (
        await call('POST', '/auth/reset-password', {
          body: { email: 'demo@nuengobgn.test', code: '123456', newPassword: 'NewPassword99!' },
        })
      ).status,
    ).toBe(200);
    expect(
      (await call('POST', '/auth/refresh', { body: { refreshToken: a.refreshToken } })).status,
    ).toBe(401);
    expect((await login('demo@nuengobgn.test', 'NewPassword99!')).accessToken).toBeTruthy();
  });
});

describe('favorites', () => {
  it('is idempotent, per-user, and hides unpublished destinations', async () => {
    const { accessToken: t } = await login();
    expect((await call('PUT', `/users/me/favorites/${D(2)}`, { token: t })).status).toBe(204);
    expect((await call('PUT', `/users/me/favorites/${D(2)}`, { token: t })).status).toBe(204);
    const list = await call('GET', '/users/me/favorites', { token: t });
    expect(list.body.items.filter((d: Body) => d.id === D(2))).toHaveLength(1);
    expect((await call('PUT', `/users/me/favorites/${D(11)}`, { token: t })).status).toBe(404);
    await call('DELETE', `/users/me/favorites/${D(2)}`, { token: t });
    expect(
      (await call('GET', '/users/me/favorites', { token: t })).body.items.some(
        (d: Body) => d.id === D(2),
      ),
    ).toBe(false);
  });
});

describe('trips (ownership and rules)', () => {
  const tripId = 'f1000000-0000-4000-8000-000000000001';
  it("never lets another user read, change or delete someone's trip (IDOR)", async () => {
    const other = await registerUser('other@example.test');
    expect((await call('GET', `/trips/${tripId}`, { token: other.accessToken })).status).toBe(404);
    expect(
      (
        await call('PATCH', `/trips/${tripId}`, {
          token: other.accessToken,
          body: { title: 'Hacked' },
        })
      ).status,
    ).toBe(404);
    expect((await call('DELETE', `/trips/${tripId}`, { token: other.accessToken })).status).toBe(
      404,
    );
    expect(
      (
        await call('POST', `/trips/${tripId}/items`, {
          token: other.accessToken,
          body: { destinationId: D(1) },
        })
      ).status,
    ).toBe(404);
    expect((await call('GET', '/trips', { token: other.accessToken })).body.items).toHaveLength(0);
    expect((await call('GET', `/trips/${tripId}`)).status).toBe(401);
  });
  it('validates dates and items; adding a place never creates a booking', async () => {
    const { accessToken: t } = await login();
    expect(
      (
        await call('POST', '/trips', {
          token: t,
          body: { title: 'Bad', startDate: '2026-12-10', endDate: '2026-12-09' },
        })
      ).status,
    ).toBe(400);
    const c = await call('POST', '/trips', {
      token: t,
      body: { title: 'Short trip', startDate: '2026-12-01', endDate: '2026-12-03' },
    });
    expect(c.status).toBe(201);
    const id = c.body.id as string;
    expect(
      (await call('POST', `/trips/${id}/items`, { token: t, body: { destinationId: D(11) } }))
        .status,
    ).toBe(404); // draft
    const out = await call('POST', `/trips/${id}/items`, {
      token: t,
      body: { destinationId: D(1), visitDate: '2026-12-09' },
    });
    expect(out.status).toBe(422);
    expect(out.body.error.code).toBe('TRIP_ITEM_OUT_OF_RANGE');
    expect(
      (
        await call('POST', `/trips/${id}/items`, {
          token: t,
          body: { destinationId: D(1), startTime: '14:00', endTime: '09:00' },
        })
      ).status,
    ).toBe(400);
    const bookingsBefore = (await call('GET', '/bookings/me', { token: t })).body.total;
    const a = await call('POST', `/trips/${id}/items`, {
      token: t,
      body: { destinationId: D(1), visitDate: '2026-12-01' },
    });
    const b = await call('POST', `/trips/${id}/items`, {
      token: t,
      body: { destinationId: D(2), visitDate: '2026-12-02' },
    });
    expect(a.status).toBe(201);
    expect((await call('GET', '/bookings/me', { token: t })).body.total).toBe(bookingsBefore);
    // reorder
    const re = await call('PUT', `/trips/${id}/items/order`, {
      token: t,
      body: { itemIds: [b.body.id, a.body.id] },
    });
    expect(re.body.items.map((i: Body) => i.id)).toEqual([b.body.id, a.body.id]);
    expect(
      (await call('PUT', `/trips/${id}/items/order`, { token: t, body: { itemIds: [a.body.id] } }))
        .status,
    ).toBe(400);
    // shortening flags items instead of deleting them
    const shorter = await call('PATCH', `/trips/${id}`, {
      token: t,
      body: { endDate: '2026-12-01' },
    });
    expect(shorter.body.items).toHaveLength(2);
    expect(shorter.body.items.find((i: Body) => i.id === b.body.id).outOfRange).toBe(true);
    // delete reindexes
    await call('DELETE', `/trips/${id}/items/${b.body.id}`, { token: t });
    expect((await call('GET', `/trips/${id}`, { token: t })).body.items[0].displayOrder).toBe(1);
    expect((await call('DELETE', `/trips/${id}`, { token: t })).status).toBe(204);
  });
});

describe('reviews', () => {
  it('allows one review per destination, validates rating and hides pending reviews from others', async () => {
    const { accessToken: t } = await login();
    expect(
      (await call('POST', `/destinations/${D(9)}/reviews`, { token: t, body: { rating: 6 } }))
        .status,
    ).toBe(400);
    const c = await call('POST', `/destinations/${D(9)}/reviews`, {
      token: t,
      body: { rating: 4, comment: 'Nice' },
    });
    expect(c.status).toBe(201);
    expect(c.body.status).toBe('PENDING');
    expect(
      (await call('POST', `/destinations/${D(9)}/reviews`, { token: t, body: { rating: 5 } })).body
        .error.code,
    ).toBe('REVIEW_ALREADY_EXISTS');
    expect(
      (await call('GET', `/destinations/${D(9)}/reviews`)).body.items.some(
        (r: Body) => r.id === c.body.id,
      ),
    ).toBe(false); // guests do not see it
    expect(
      (await call('GET', `/destinations/${D(9)}/reviews`, { token: t })).body.items.some(
        (r: Body) => r.isMine && r.status === 'PENDING',
      ),
    ).toBe(true);
    const other = await registerUser('rev2@example.test');
    expect(
      (
        await call('PATCH', `/reviews/${c.body.id}`, {
          token: other.accessToken,
          body: { rating: 1 },
        })
      ).status,
    ).toBe(404);
    expect((await call('DELETE', `/reviews/${c.body.id}`, { token: t })).status).toBe(204);
  });
  it('sends an edited published review back to moderation', async () => {
    const { accessToken: t } = await login();
    const c = await call('POST', `/destinations/${D(10)}/reviews`, {
      token: t,
      body: { rating: 4 },
    });
    await call('POST', `/__dev/reviews/${c.body.id}/publish`, { token: t });
    expect((await call('GET', `/destinations/${D(10)}`)).body.reviewCount).toBe(1);
    const e = await call('PATCH', `/reviews/${c.body.id}`, {
      token: t,
      body: { comment: 'Edited' },
    });
    expect(e.body.status).toBe('PENDING');
  });
});

describe('services and bookings', () => {
  const base = () => ({
    serviceId: S(1),
    startDate: addDays(today(), 20),
    endDate: addDays(today(), 22),
    guestCount: 2,
    contactName: 'Demo',
    contactPhone: '+251911234567',
  });

  it('shows only published services', async () => {
    const r = await call('GET', '/services', { query: { limit: 50 } });
    expect(r.body.total).toBe(7);
    expect((await call('GET', `/services/${S(8)}`)).status).toBe(404);
    expect((await call('GET', '/services', { query: { type: 'HOTEL' } })).body.total).toBe(3);
  });

  it('creates PENDING requests idempotently and validates input', async () => {
    const { accessToken: t } = await login();
    expect((await call('POST', '/bookings', { token: t, body: base() })).body.error.code).toBe(
      'IDEMPOTENCY_KEY_REQUIRED',
    );
    const c = await call('POST', '/bookings', { token: t, body: base(), key: 'k1' });
    expect(c.status).toBe(201);
    expect(c.body.status).toBe('PENDING');
    expect(c.body.history).toHaveLength(1);
    const replay = await call('POST', '/bookings', { token: t, body: base(), key: 'k1' });
    expect(replay.body.id).toBe(c.body.id);
    expect(
      (await call('GET', '/bookings/me', { token: t })).body.items.filter(
        (b: Body) => b.id === c.body.id,
      ),
    ).toHaveLength(1);
    expect(
      (await call('POST', '/bookings', { token: t, body: base(), key: 'k2' })).body.error.code,
    ).toBe('BOOKING_DUPLICATE_ACTIVE');
    expect(
      (await call('POST', '/bookings', { token: t, body: { ...base(), guestCount: 0 }, key: 'k3' }))
        .status,
    ).toBe(400);
    expect(
      (
        await call('POST', '/bookings', {
          token: t,
          body: {
            ...base(),
            guestCount: 9,
            startDate: addDays(today(), 60),
            endDate: addDays(today(), 61),
          },
          key: 'k4',
        })
      ).status,
    ).toBe(422);
    expect(
      (
        await call('POST', '/bookings', {
          token: t,
          body: { ...base(), startDate: addDays(today(), -1), endDate: today() },
          key: 'k5',
        })
      ).status,
    ).toBe(422);
    expect(
      (
        await call('POST', '/bookings', {
          token: t,
          body: { ...base(), startDate: addDays(today(), 40), endDate: undefined },
          key: 'k6',
        })
      ).status,
    ).toBe(422); // hotel needs check-out
    expect(
      (
        await call('POST', '/bookings', {
          token: t,
          body: {
            ...base(),
            serviceId: S(8),
            startDate: addDays(today(), 70),
            endDate: addDays(today(), 71),
          },
          key: 'k7',
        })
      ).status,
    ).toBe(404); // draft service
  });

  it('blocks unverified users and other users from reading bookings', async () => {
    const u = await registerUser('book@example.test');
    expect(
      (await call('POST', '/bookings', { token: u.accessToken, body: base(), key: 'u1' })).body
        .error.code,
    ).toBe('EMAIL_NOT_VERIFIED');
    const { accessToken: t } = await login();
    const own = (await call('GET', '/bookings/me', { token: t })).body.items[0];
    expect((await call('GET', `/bookings/${own.id}`, { token: u.accessToken })).status).toBe(404);
    expect(
      (await call('POST', `/bookings/${own.id}/cancel`, { token: u.accessToken })).status,
    ).toBe(404);
  });

  it('follows the status machine and notifies the user', async () => {
    const { accessToken: t } = await login();
    const c = await call('POST', '/bookings', {
      token: t,
      body: {
        ...base(),
        serviceId: S(2),
        startDate: addDays(today(), 50),
        endDate: addDays(today(), 52),
      },
      key: 'sm1',
    });
    const id = c.body.id as string;
    const unread = (await call('GET', '/notifications/unread-count', { token: t })).body.count;
    const conf = await call('POST', `/__dev/bookings/${id}/confirm`, { token: t, body: {} });
    expect(conf.body.status).toBe('CONFIRMED');
    expect(conf.body.adminNote).toBeTruthy();
    expect((await call('GET', '/notifications/unread-count', { token: t })).body.count).toBe(
      unread + 1,
    );
    expect((await call('POST', `/bookings/${id}/cancel`, { token: t })).body.error.code).toBe(
      'BOOKING_INVALID_TRANSITION',
    ); // users cannot cancel confirmed
    expect(
      (await call('POST', `/__dev/bookings/${id}/reject`, { token: t, body: {} })).status,
    ).toBe(409);
    expect(
      (await call('GET', `/bookings/${id}`, { token: t })).body.history.map((h: Body) => h.status),
    ).toEqual(['PENDING', 'CONFIRMED']);
  });

  it('lets users cancel while pending and expires stale pending requests', async () => {
    const { accessToken: t } = await login();
    const c = await call('POST', '/bookings', {
      token: t,
      body: {
        ...base(),
        serviceId: S(3),
        startDate: addDays(today(), 80),
        endDate: addDays(today(), 82),
      },
      key: 'ex1',
    });
    expect((await call('POST', `/bookings/${c.body.id}/cancel`, { token: t })).body.status).toBe(
      'CANCELLED',
    );
    const d = await call('POST', '/bookings', {
      token: t,
      body: {
        ...base(),
        serviceId: S(3),
        startDate: addDays(today(), 90),
        endDate: addDays(today(), 92),
      },
      key: 'ex2',
    });
    now = new Date(now.getTime() + 8 * 86_400_000);
    const t2 = (await login()).accessToken;
    expect((await call('GET', `/bookings/${d.body.id}`, { token: t2 })).body.status).toBe(
      'EXPIRED',
    );
  });

  it('never words a pending request as confirmed', async () => {
    const { accessToken: t } = await login();
    const c = await call('POST', '/bookings', {
      token: t,
      body: {
        ...base(),
        serviceId: S(2),
        startDate: addDays(today(), 55),
        endDate: addDays(today(), 56),
      },
      key: 'w1',
    });
    const n = (await call('GET', '/notifications', { token: t })).body.items.find(
      (x: Body) => x.data?.bookingId === c.body.id,
    );
    expect(n.body.toLowerCase()).toContain('pending');
    expect(n.body.toLowerCase()).not.toContain('confirmed');
  });
});

describe('account', () => {
  it('deletes an account, anonymizing bookings and revoking sessions', async () => {
    const a = await login();
    expect(
      (await call('DELETE', '/users/me', { token: a.accessToken, body: { password: 'wrong' } }))
        .status,
    ).toBe(401);
    expect(
      (
        await call('DELETE', '/users/me', {
          token: a.accessToken,
          body: { password: 'Password123!' },
        })
      ).status,
    ).toBe(204);
    expect(
      (
        await call('POST', '/auth/login', {
          body: { email: 'demo@nuengobgn.test', password: 'Password123!' },
        })
      ).status,
    ).toBe(401);
    expect((await call('GET', '/users/me', { token: a.accessToken })).status).toBe(401);
  });
  it('marks notifications as read only for the owner', async () => {
    const a = await login();
    const first = (await call('GET', '/notifications', { token: a.accessToken })).body.items[0];
    const other = await registerUser('notif@example.test');
    expect(
      (await call('PATCH', `/notifications/${first.id}/read`, { token: other.accessToken })).status,
    ).toBe(404);
    expect(
      (await call('PATCH', `/notifications/${first.id}/read`, { token: a.accessToken })).body
        .readAt,
    ).toBeTruthy();
    await call('POST', '/notifications/read-all', { token: a.accessToken });
    expect(
      (await call('GET', '/notifications/unread-count', { token: a.accessToken })).body.count,
    ).toBe(0);
  });
});
