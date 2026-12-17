import type { ApiErrorBody } from '@nu/shared';
import { clearTokens, getAccessToken, getRefreshToken, setTokens } from './tokenStore';
import { NetworkError, transport, type TransportRequest } from './transport';

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: { field?: string; issue: string }[],
    public requestId?: string,
  ) {
    super(message);
  }
  /** Field-level messages for forms: { email: 'Already used' } */
  fieldErrors(): Record<string, string> {
    const out: Record<string, string> = {};
    for (const d of this.details ?? []) if (d.field && !out[d.field]) out[d.field] = d.issue;
    return out;
  }
}
export const NETWORK_OFFLINE = 'NETWORK_OFFLINE';
export const isOfflineError = (e: unknown): e is ApiError =>
  e instanceof ApiError && e.code === NETWORK_OFFLINE;
export const errorMessage = (e: unknown, fallback = 'Something went wrong. Please try again.') =>
  isOfflineError(e)
    ? 'You appear to be offline. Check your connection and try again.'
    : e instanceof ApiError
      ? e.message
      : fallback;

type Listener = () => void;
const expiredListeners = new Set<Listener>();
export const onSessionExpired = (l: Listener) => (
  expiredListeners.add(l),
  () => void expiredListeners.delete(l)
);

export interface RequestOptions {
  body?: unknown;
  query?: TransportRequest['query'];
  /** 'required': must be signed in. 'optional' (default): token attached when present. 'none': never send a token. */
  auth?: 'required' | 'optional' | 'none';
  idempotencyKey?: string;
}

let refreshing: Promise<boolean> | null = null;
/** Single-flight refresh: concurrent 401s share one refresh call (FR-AUTH-03). */
async function refreshSession(): Promise<boolean> {
  if (!refreshing) {
    refreshing = (async () => {
      const refreshToken = await getRefreshToken();
      if (!refreshToken) return false;
      try {
        const res = await transport.send({
          method: 'POST',
          path: '/auth/refresh',
          body: { refreshToken },
          headers: {},
        });
        if (res.status !== 200) throw new Error('refresh failed');
        const b = res.body as { accessToken: string; refreshToken: string };
        await setTokens(b.accessToken, b.refreshToken);
        return true;
      } catch (e) {
        if (e instanceof NetworkError) return true; // keep the session while offline; caller will see the offline error
        await clearTokens();
        expiredListeners.forEach((l) => l());
        return false;
      }
    })().finally(() => void (refreshing = null));
  }
  return refreshing;
}

async function send(
  method: TransportRequest['method'],
  path: string,
  o: RequestOptions,
  token: string | null,
) {
  const headers: Record<string, string> = {};
  if (token && o.auth !== 'none') headers.Authorization = `Bearer ${token}`;
  if (o.idempotencyKey) headers['Idempotency-Key'] = o.idempotencyKey;
  try {
    return await transport.send({ method, path, query: o.query, body: o.body, headers });
  } catch (e) {
    if (e instanceof NetworkError)
      throw new ApiError(0, NETWORK_OFFLINE, 'You appear to be offline.');
    throw e;
  }
}

export async function request<T>(
  method: TransportRequest['method'],
  path: string,
  o: RequestOptions = {},
): Promise<T> {
  let token = o.auth === 'none' ? null : await getAccessToken();
  let res = await send(method, path, o, token);

  if (res.status === 401 && token) {
    const refreshed = await refreshSession();
    if (refreshed) {
      token = await getAccessToken();
      res = await send(method, path, o, token);
    }
    if (res.status === 401 && o.auth === 'optional' && !(await getAccessToken()))
      res = await send(method, path, o, null);
  }

  if (res.status >= 200 && res.status < 300) return (res.body ?? undefined) as T;
  const err = (res.body as ApiErrorBody | null)?.error;
  throw new ApiError(
    res.status,
    err?.code ?? 'UNKNOWN',
    err?.message ?? 'Something went wrong.',
    err?.details,
    err?.requestId,
  );
}
