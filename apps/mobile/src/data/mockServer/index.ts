import { ErrorCode } from '@nu/shared';
import { buildSeed } from '../seed';
import { sweep } from './bookingLogic';
import type { Db, StorageAdapter } from './db';
import { HttpError, notFound } from './errors';
import { authRoutes } from './handlers/auth';
import { catalogRoutes } from './handlers/catalog';
import { devRoutes } from './handlers/dev';
import { notificationRoutes } from './handlers/notifications';
import { serviceRoutes } from './handlers/services';
import { tripRoutes } from './handlers/trips';
import { userRoutes } from './handlers/users';
import { Router, isResponse, ok, type Ctx, type MockRequest, type MockResponse } from './router';
import { bearer, verifyAccess } from './tokens';

export type { MockRequest, MockResponse, StorageAdapter };
export { memoryStorage } from './db';

export interface MockServerOptions {
  storage: StorageAdapter;
  clock?: () => Date;
  seed?: (now: Date) => Db;
}

/**
 * In-app mock of the REST API (SRS section 8). It answers the same paths, status codes, headers and JSON shapes
 * as the future NestJS API, including auth, ownership checks, validation, pagination and the booking state machine.
 */
export function createMockServer(opts: MockServerOptions) {
  const clock = opts.clock ?? (() => new Date());
  const seed = opts.seed ?? buildSeed;
  let db: Db | null = null;

  const router = new Router();
  // Order matters only inside a module (e.g. /destinations/slug/:slug before /destinations/:id).
  authRoutes(router);
  userRoutes(router);
  catalogRoutes(router);
  tripRoutes(router);
  serviceRoutes(router);
  notificationRoutes(router);
  devRoutes(router);
  router.post('/__dev/reset', () => {
    db = seed(clock());
    return ok({ reset: true });
  });

  async function ensure(): Promise<Db> {
    if (db) return db;
    const raw = await opts.storage.load();
    try {
      db = raw ? (JSON.parse(raw) as Db) : seed(clock());
    } catch {
      db = seed(clock());
    }
    return db;
  }

  const errorResponse = (e: HttpError): MockResponse => ({
    status: e.status,
    body: {
      error: {
        code: e.code,
        message: e.message,
        ...(e.details && { details: e.details }),
        requestId: `mock-${Math.random().toString(36).slice(2, 10)}`,
      },
    },
  });

  async function handle(req: MockRequest): Promise<MockResponse> {
    const database = await ensure();
    const now = clock();
    const headers = Object.fromEntries(
      Object.entries(req.headers ?? {}).map(([k, v]) => [k.toLowerCase(), v]),
    );
    let response: MockResponse;
    try {
      sweep(database, now); // simulates the scheduled jobs
      const matched = router.match(req.method, req.path.replace(/\/+$/, '') || '/');
      if (!matched) throw notFound('That endpoint does not exist.');
      const token = bearer(headers.authorization);
      const query: Record<string, string> = {};
      for (const [k, v] of Object.entries(req.query ?? {}))
        if (v !== undefined && v !== null && v !== '') query[k] = String(v);
      const ctx: Ctx = {
        req,
        params: matched.params,
        query,
        body: req.body,
        db: database,
        now,
        userId: () => verifyAccess(database, token, now),
        optionalUserId: () => (token ? verifyAccess(database, token, now) : null),
        header: (name) => headers[name.toLowerCase()],
      };
      const out = matched.handler(ctx);
      response = isResponse(out) ? out : ok(out);
    } catch (e) {
      if (e instanceof HttpError) response = errorResponse(e);
      else {
        console.error('[mock-server] unexpected error', e);
        response = errorResponse(
          new HttpError(500, ErrorCode.INTERNAL_ERROR, 'Something went wrong. Please try again.'),
        );
      }
    }
    await opts.storage.save(JSON.stringify(database));
    return response;
  }

  return {
    /** Every route the mock serves (used to generate docs/api-contract). */
    routes: () => router.routes.map((r) => ({ method: r.method, path: r.path })),
    handle,
    async reset() {
      db = seed(clock());
      await opts.storage.save(JSON.stringify(db));
    },
    async clearStorage() {
      db = null;
      await opts.storage.clear();
    },
  };
}
export type MockServer = ReturnType<typeof createMockServer>;
