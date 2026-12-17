import fs from 'fs';
import path from 'path';
import { ErrorCode } from '@nu/shared';
import { registerAdminRoutes } from './adminRoutes';
import {
  bearer,
  HttpError,
  isResponse,
  notFound,
  ok,
  Router,
  sweepBookings,
  verifyAccess,
  type Ctx,
  type MockRequest,
  type MockResponse,
} from './helpers';
import { buildUnifiedSeed } from './seed';
import { registerTravelerRoutes } from './travelerRoutes';
import type { SharedDb } from './types';
import { resolveUploadUrls } from './uploads';

export { buildUnifiedSeed, DEMO_ACCOUNTS } from './seed';
export { buildAdminState } from './adminRoutes';
export {
  parseMultipartImage,
  readUploadedImage,
  saveUploadedImage,
  resolveUploadUrls,
} from './uploads';
export type { SharedDb } from './types';

export interface SharedMockAppOptions {
  dataDir?: string;
  persist?: boolean;
  clock?: () => Date;
}

export function createSharedMockApp(opts: SharedMockAppOptions = {}) {
  const clock = opts.clock ?? (() => new Date());
  const dataDir = opts.dataDir ?? path.resolve(process.cwd(), '.mock-data');
  const dbPath = path.join(dataDir, 'db.json');
  const uploadsDir = path.join(dataDir, 'uploads');
  const persist = opts.persist ?? true;

  let db: SharedDb | null = null;

  function loadDb(): SharedDb {
    if (db) return db;
    if (persist && fs.existsSync(dbPath)) {
      try {
        db = JSON.parse(fs.readFileSync(dbPath, 'utf8')) as SharedDb;
        return db;
      } catch {
        // fall through to seed
      }
    }
    db = buildUnifiedSeed(clock());
    saveDb();
    return db;
  }

  function saveDb(): void {
    if (!persist || !db) return;
    fs.mkdirSync(dataDir, { recursive: true });
    fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), 'utf8');
  }

  function resetDb(): void {
    db = buildUnifiedSeed(clock());
    saveDb();
  }

  const router = new Router();
  registerTravelerRoutes(router);
  registerAdminRoutes(router, resetDb);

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

  function handle(req: MockRequest): MockResponse {
    const database = loadDb();
    const now = clock();
    const headers = Object.fromEntries(
      Object.entries(req.headers ?? {}).map(([k, v]) => [k.toLowerCase(), v]),
    );
    const origin = req.origin ?? '';
    let response: MockResponse;

    try {
      sweepBookings(database, now);
      const cleanPath = req.path.replace(/^\/api\/v1/, '').replace(/\/+$/, '') || '/';
      const matched = router.match(req.method, cleanPath);
      if (!matched) throw notFound(`Endpoint ${req.method} ${cleanPath} does not exist.`);

      const token = bearer(headers.authorization);
      const query: Record<string, string> = {};
      for (const [k, v] of Object.entries(req.query ?? {})) {
        if (v !== undefined && v !== null && v !== '') query[k] = String(v);
      }

      const ctx: Ctx = {
        req,
        params: matched.params,
        query,
        body: req.body,
        db: database,
        now,
        origin,
        uploadsDir,
        userId: () => verifyAccess(database, token, now),
        optionalUserId: () => (token ? verifyAccess(database, token, now) : null),
        header: (name) => headers[name.toLowerCase()],
      };

      const out = matched.handler(ctx);
      response = isResponse(out) ? out : ok(out);
    } catch (e) {
      if (e instanceof HttpError) {
        response = errorResponse(e);
      } else {
        console.error('[shared-mock-server] unexpected error:', e);
        response = errorResponse(
          new HttpError(500, ErrorCode.INTERNAL_ERROR, 'Something went wrong. Please try again.'),
        );
      }
    }

    saveDb();
    return {
      status: response.status,
      body:
        response.body == null
          ? null
          : resolveUploadUrls(JSON.parse(JSON.stringify(response.body)), origin),
    };
  }

  return {
    handle,
    resetDb,
    uploadsDir,
    dbPath,
    getDb: loadDb,
  };
}
