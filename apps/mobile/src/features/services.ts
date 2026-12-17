import type { CreateBookingInput } from '@nu/shared';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, type ServiceQuery } from '../api/endpoints';
import { keys } from '../lib/keys';
import { useAuth } from '../state/AuthProvider';

export function useServices(params: Omit<ServiceQuery, 'cursor'>) {
  return useInfiniteQuery({
    queryKey: keys.services(params),
    queryFn: ({ pageParam }) => api.services.list({ ...params, limit: 20, cursor: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
}
export const useService = (id: string) =>
  useQuery({ queryKey: keys.service(id), queryFn: () => api.services.get(id) });

export function useBookings() {
  const { status } = useAuth();
  return useQuery({
    queryKey: keys.bookings,
    queryFn: () => api.bookings.list(),
    enabled: status === 'authed',
  });
}
export const useBooking = (id: string) =>
  useQuery({
    queryKey: keys.booking(id),
    queryFn: () => api.bookings.get(id),
    refetchOnMount: 'always',
  });

/** `idempotencyKey` is created once per form so a double tap or retry never creates two requests (FR-BKG-04). */
export function useCreateBooking(idempotencyKey: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (b: CreateBookingInput) => api.bookings.create(b, idempotencyKey),
    onSuccess: (booking) => {
      qc.setQueryData(keys.booking(booking.id), booking);
      void qc.invalidateQueries({ queryKey: keys.bookings });
      void qc.invalidateQueries({ queryKey: keys.notifications });
    },
  });
}
export function useCancelBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.bookings.cancel(id),
    onSuccess: (b) => {
      qc.setQueryData(keys.booking(b.id), b);
      void qc.invalidateQueries({ queryKey: keys.bookings });
      void qc.invalidateQueries({ queryKey: keys.notifications });
    },
  });
}
