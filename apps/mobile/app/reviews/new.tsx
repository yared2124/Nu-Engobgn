import { createReviewSchema, LIMITS } from '@nu/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert } from 'react-native';
import { ApiError, errorMessage } from '../../src/api/client';
import { Banner, Button, RatingStars, Screen, Text, TextField } from '../../src/components';
import { useCreateReview, useUpdateReview } from '../../src/features/reviews';
import { first } from '../../src/lib/params';
import { useRequireAuth } from '../../src/state/AuthProvider';

export default function WriteReview() {
  const router = useRouter();
  const p = useLocalSearchParams<{
    destinationId: string;
    name?: string;
    reviewId?: string;
    rating?: string;
    comment?: string;
  }>();
  const destinationId = first(p.destinationId)!;
  const reviewId = first(p.reviewId);
  const [rating, setRating] = useState(Number(first(p.rating) ?? 0));
  const [comment, setComment] = useState(first(p.comment) ?? '');
  const [error, setError] = useState<string | null>(null);
  const [fieldErr, setFieldErr] = useState<Record<string, string>>({});
  const create = useCreateReview(destinationId);
  const update = useUpdateReview(destinationId);
  const requireAuth = useRequireAuth();
  const busy = create.isPending || update.isPending;

  async function submit() {
    setError(null);
    if (!requireAuth({ verified: true })) return;
    const parsed = createReviewSchema.safeParse({ rating, comment: comment || undefined });
    if (!parsed.success)
      return setFieldErr({
        rating: rating === 0 ? 'Choose a rating from 1 to 5.' : 'Check your review.',
      });
    setFieldErr({});
    try {
      if (reviewId) await update.mutateAsync({ id: reviewId, ...parsed.data });
      else await create.mutateAsync(parsed.data);
      Alert.alert('Thank you', 'Your review will appear after a quick check by our team.');
      router.back();
    } catch (e) {
      if (e instanceof ApiError) setFieldErr(e.fieldErrors());
      setError(errorMessage(e));
    }
  }
  return (
    <Screen>
      <Text variant="heading">{first(p.name) ?? 'Your review'}</Text>
      {error ? <Banner kind="danger" message={error} /> : null}
      <Text variant="label">Your rating</Text>
      <RatingStars value={rating} onChange={setRating} />
      {fieldErr.rating ? (
        <Text variant="caption" color="dangerText">
          {fieldErr.rating}
        </Text>
      ) : null}
      <TextField
        label="Your review (optional)"
        value={comment}
        onChangeText={setComment}
        multiline
        maxLength={LIMITS.REVIEW_COMMENT_MAX}
        error={fieldErr.comment}
        hint={`${comment.length}/${LIMITS.REVIEW_COMMENT_MAX}. Share what helped you plan. Be kind and honest.`}
      />
      <Banner
        kind="info"
        message="Reviews are checked before they appear. Editing a published review sends it for a new check."
      />
      <Button
        label={reviewId ? 'Save changes' : 'Submit review'}
        loading={busy}
        disabled={rating === 0}
        onPress={() => void submit()}
      />
    </Screen>
  );
}
