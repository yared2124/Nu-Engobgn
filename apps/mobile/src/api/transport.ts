import { API_URL, APP_VERSION, MOCK_LATENCY_MS, USE_MOCK } from '../config';
import { asyncStorageAdapter } from '../data/asyncStorageAdapter';
import { createMockServer } from '../data/mockServer';
import { isSimulatedOffline } from './devControls';

export interface TransportRequest {
  method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  path: string; // /destinations/123 (no /api/v1 prefix)
  query?: Record<string, string | number | boolean | undefined | null>;
  body?: unknown;
  headers: Record<string, string>;
}
export interface TransportResponse {
  status: number;
  body: unknown;
}
export class NetworkError extends Error {
  constructor(message = 'No connection') {
    super(message);
  }
}
export interface Transport {
  send(req: TransportRequest): Promise<TransportResponse>;
}

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Mock transport: same contract as HTTP, served by src/data/mockServer. */
const mockServer = createMockServer({ storage: asyncStorageAdapter });
const mockTransport: Transport = {
  async send(req) {
    if (isSimulatedOffline()) {
      await wait(300);
      throw new NetworkError();
    }
    await wait(MOCK_LATENCY_MS);
    const res = await mockServer.handle({
      method: req.method,
      path: req.path,
      query: req.query,
      body: req.body,
      headers: req.headers,
    });
    // Round-trip through JSON so screens can never mutate the mock database by accident.
    return {
      status: res.status,
      body: res.body == null ? null : JSON.parse(JSON.stringify(res.body)),
    };
  },
};

/** HTTP transport for the real NestJS API (EXPO_PUBLIC_USE_MOCK=false). */
function buildUrl(path: string, query?: TransportRequest['query']): string {
  const qs = Object.entries(query ?? {})
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join('&');
  return `${API_URL}${path}${qs ? `?${qs}` : ''}`;
}
const httpTransport: Transport = {
  async send(req) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10_000);
    try {
      const res = await fetch(buildUrl(req.path, req.query), {
        method: req.method,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'X-App-Version': APP_VERSION,
          ...req.headers,
        },
        body: req.body === undefined ? undefined : JSON.stringify(req.body),
        signal: controller.signal,
      });
      const text = await res.text();
      return { status: res.status, body: text ? (JSON.parse(text) as unknown) : null };
    } catch {
      throw new NetworkError(); // offline, DNS failure, timeout
    } finally {
      clearTimeout(timer);
    }
  },
};

export const transport: Transport = USE_MOCK ? mockTransport : httpTransport;
export const resetMockDatabase = () => mockServer.reset();
