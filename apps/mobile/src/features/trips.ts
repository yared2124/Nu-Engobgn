import type { CreateTripInput, CreateTripItemInput } from '@nu/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/endpoints';
import { keys } from '../lib/keys';
import { useAuth } from '../state/AuthProvider';
import type { TripDetail, TripDto } from '../types/api';

export function useTrips() {
  const { status } = useAuth();
  return useQuery({ queryKey: keys.trips, queryFn: api.trips.list, enabled: status === 'authed' });
}
export const useTrip = (id: string) =>
  useQuery({ queryKey: keys.trip(id), queryFn: () => api.trips.get(id) });

function useRefreshTrips() {
  const qc = useQueryClient();
  return (trip?: TripDetail) => {
    if (trip) qc.setQueryData(keys.trip(trip.id), trip);
    void qc.invalidateQueries({ queryKey: keys.trips });
  };
}
export function useCreateTrip() {
  const refresh = useRefreshTrips();
  return useMutation({
    mutationFn: (b: CreateTripInput) => api.trips.create(b),
    onSuccess: refresh,
  });
}
export function useUpdateTrip(id: string) {
  const refresh = useRefreshTrips();
  return useMutation({
    mutationFn: (b: Partial<CreateTripInput> & { status?: TripDto['status'] }) =>
      api.trips.update(id, b),
    onSuccess: refresh,
  });
}
export function useDeleteTrip() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.trips.remove(id),
    onSuccess: (_d, id) => {
      qc.removeQueries({ queryKey: keys.trip(id) });
      void qc.invalidateQueries({ queryKey: keys.trips });
    },
  });
}
export function useAddTripItem(tripId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (b: CreateTripItemInput) => api.trips.addItem(tripId, b),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: keys.trip(tripId) });
      void qc.invalidateQueries({ queryKey: keys.trips });
    },
  });
}
export function useUpdateTripItem(tripId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      itemId,
      ...b
    }: {
      itemId: string;
      visitDate?: string | null;
      startTime?: string | null;
      endTime?: string | null;
      notes?: string | null;
    }) => api.trips.updateItem(tripId, itemId, b),
    onSuccess: () => void qc.invalidateQueries({ queryKey: keys.trip(tripId) }),
  });
}
export function useRemoveTripItem(tripId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (itemId: string) => api.trips.removeItem(tripId, itemId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: keys.trip(tripId) });
      void qc.invalidateQueries({ queryKey: keys.trips });
    },
  });
}
export function useReorderTrip(tripId: string) {
  const refresh = useRefreshTrips();
  return useMutation({
    mutationFn: (ids: string[]) => api.trips.reorder(tripId, ids),
    onSuccess: refresh,
  });
}
