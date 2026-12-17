import type { CreateReviewInput } from '@nu/shared';
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/endpoints';
import { keys } from '../lib/keys';

export function useReviews(destinationId: string) {
  return useInfiniteQuery({
    queryKey: keys.reviews(destinationId),
    queryFn: ({ pageParam }) => api.reviews.list(destinationId, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
}

function useInvalidateReviews(destinationId: string) {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: keys.reviews(destinationId) });
    void qc.invalidateQueries({ queryKey: ['destinations'] }); // ratings changed
  };
}
export function useCreateReview(destinationId: string) {
  const done = useInvalidateReviews(destinationId);
  return useMutation({
    mutationFn: (b: CreateReviewInput) => api.reviews.create(destinationId, b),
    onSuccess: done,
  });
}
export function useUpdateReview(destinationId: string) {
  const done = useInvalidateReviews(destinationId);
  return useMutation({
    mutationFn: ({ id, ...b }: { id: string } & Partial<CreateReviewInput>) =>
      api.reviews.update(id, b),
    onSuccess: done,
  });
}
export function useDeleteReview(destinationId: string) {
  const done = useInvalidateReviews(destinationId);
  return useMutation({ mutationFn: (id: string) => api.reviews.remove(id), onSuccess: done });
}
export const useReportReview = () =>
  useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => api.reviews.report(id, reason),
  });
export function useToggleReviewHelpful(destinationId: string) {
  const done = useInvalidateReviews(destinationId);
  return useMutation({
    mutationFn: (id: string) => api.reviews.toggleHelpful(id),
    onSuccess: done,
  });
}
