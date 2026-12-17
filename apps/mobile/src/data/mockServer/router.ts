import type { Db } from './db';

export interface MockRequest {
  method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  path: string; // e.g. /destinations/123 (without /api/v1)
  query?: Record<string, string | number | boolean | undefined | null>;
  body?: unknown;
  headers?: Record<string, string>;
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
  db: Db;
  now: Date;
  /** Verified user id from the Bearer token; throws 401 when missing, invalid or expired. */
  userId(): string;
  /** null for guests; throws 401 TOKEN_EXPIRED if a token is present but expired. */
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
