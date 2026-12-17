import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { QueryClient } from '@tanstack/react-query';
import { ApiError } from '../api/client';
import { GUEST, PERSISTED_ROOTS } from '../lib/keys';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: 7 * 24 * 3600_000,
      networkMode: 'offlineFirst', // try the cache first; offline errors surface without crashing (NFR-REL-01)
      retry: (count, err) =>
        !(err instanceof ApiError && err.status >= 400 && err.status < 500) && count < 2,
    },
    mutations: { networkMode: 'online' },
  },
});

export const persister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: 'nu.query.cache.v1',
  throttleTime: 2000,
});

export const persistOptions = {
  persister,
  maxAge: 7 * 24 * 3600_000,
  dehydrateOptions: {
    // Only public catalog content is written to disk (FR-OFF-07).
    shouldDehydrateQuery: (q: { state: { status: string }; queryKey: readonly unknown[] }) =>
      q.state.status === 'success' &&
      PERSISTED_ROOTS.includes(String(q.queryKey[0])) &&
      (q.queryKey[0] !== 'destinations' || q.queryKey[1] === GUEST),
  },
};

/** Clears everything tied to a signed-in user (logout, session expiry, account deletion). */
export function purgeUserData() {
  const keep = (key: readonly unknown[]) =>
    PERSISTED_ROOTS.includes(String(key[0])) && (key[0] !== 'destinations' || key[1] === GUEST);
  queryClient.removeQueries({ predicate: (q) => !keep(q.queryKey) });
  queryClient.removeQueries({
    queryKey: ['destinations'],
    predicate: (q) => q.queryKey[1] !== GUEST,
  });
}
