import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from '@tanstack/react-query';
import { api, type DestinationQuery } from '../api/endpoints';
import { isOfflineError } from '../api/client';
import { keys } from '../lib/keys';
import { useAuth } from '../state/AuthProvider';
import type { DestinationDetail, DestinationSummary, Page } from '../types/api';
import { getGuide } from './offline/offlineStore';

export const useCategories = () =>
  useQuery({
    queryKey: keys.categories,
    queryFn: api.catalog.categories,
    staleTime: 24 * 3600_000,
  });
export const useRegions = () =>
  useQuery({ queryKey: keys.regions, queryFn: api.catalog.regions, staleTime: 24 * 3600_000 });

export function useDestinations(params: Omit<DestinationQuery, 'cursor'>, enabled = true) {
  const { uid } = useAuth();
  return useInfiniteQuery({
    queryKey: keys.destinations(uid, params),
    queryFn: ({ pageParam }) =>
      api.catalog.destinations({ ...params, limit: params.limit ?? 20, cursor: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    enabled,
  });
}
export const flatten = <T>(d: InfiniteData<Page<T>> | undefined): T[] =>
  d?.pages.flatMap((p) => p.items) ?? [];

/** Destination detail. When the server is unreachable, falls back to a downloaded guide (FR-OFF-02). */
export function useDestination(id: string) {
  const { uid } = useAuth();
  return useQuery<DestinationDetail>({
    queryKey: keys.destination(uid, id),
    queryFn: async () => {
      try {
        return await api.catalog.destination(id);
      } catch (e) {
        if (isOfflineError(e)) {
          const saved = await getGuide(id);
          if (saved) return saved.destination;
        }
        throw e;
      }
    },
  });
}
export function useNearby(id: string) {
  const { uid } = useAuth();
  return useQuery({ queryKey: keys.nearby(uid, id), queryFn: () => api.catalog.nearby(id) });
}

export function useFavorites() {
  const { status } = useAuth();
  return useInfiniteQuery({
    queryKey: keys.favorites,
    queryFn: ({ pageParam }) => api.favorites.list(pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    enabled: status === 'authed',
  });
}

/** Save/unsave with an optimistic update and rollback on failure (FR-FAV-04). */
export function useToggleFavorite() {
  const qc = useQueryClient();
  const { uid } = useAuth();
  return useMutation({
    mutationFn: ({ id, makeFavorite }: { id: string; makeFavorite: boolean }) =>
      makeFavorite ? api.favorites.add(id) : api.favorites.remove(id),
    onMutate: async ({ id, makeFavorite }) => {
      const snapshots = qc.getQueriesData({ queryKey: ['destinations', uid] });
      const patch = (d: DestinationSummary) =>
        d.id === id ? { ...d, isFavorite: makeFavorite } : d;
      qc.setQueriesData({ queryKey: ['destinations', uid] }, (data: unknown) => {
        if (!data) return data;
        if (Array.isArray(data)) return (data as DestinationSummary[]).map(patch);
        const inf = data as InfiniteData<Page<DestinationSummary>>;
        if (inf.pages)
          return { ...inf, pages: inf.pages.map((p) => ({ ...p, items: p.items.map(patch) })) };
        const one = data as DestinationDetail;
        return one.id === id ? { ...one, isFavorite: makeFavorite } : data;
      });
      return { snapshots };
    },
    onError: (_e, _v, ctx) => ctx?.snapshots.forEach(([key, data]) => qc.setQueryData(key, data)),
    onSettled: () => void qc.invalidateQueries({ queryKey: keys.favorites }),
  });
}
