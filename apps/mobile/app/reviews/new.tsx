import { createReviewSchema, LIMITS } from '@nu/shared';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { ApiError, errorMessage } from '../../src/api/client';
import {
  Banner,
  Button,
  Icon,
  RatingStars,
  RemoteImage,
  Screen,
  Text,
  TextField,
} from '../../src/components';
import { validateAvatarAsset } from '../../src/features/profile/avatarValidation';
import { useCreateReview, useUpdateReview } from '../../src/features/reviews';
import { first } from '../../src/lib/params';
import { useRequireAuth } from '../../src/state/AuthProvider';
import { useTheme } from '../../src/theme';

function parsePhotosParam(raw: string | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string').slice(0, LIMITS.REVIEW_PHOTOS_MAX)
      : [];
  } catch {
    return [];
  }
}

export default function WriteReview() {
  const t = useTheme();
  const router = useRouter();
  const p = useLocalSearchParams<{
    destinationId: string;
    name?: string;
    reviewId?: string;
    rating?: string;
    comment?: string;
    photos?: string;
  }>();
  const destinationId = first(p.destinationId)!;
  const reviewId = first(p.reviewId);
  const [rating, setRating] = useState(Number(first(p.rating) ?? 0));
  const [comment, setComment] = useState(first(p.comment) ?? '');
  const [photos, setPhotos] = useState<string[]>(() => parsePhotosParam(first(p.photos)));
  const [error, setError] = useState<string | null>(null);
  const [fieldErr, setFieldErr] = useState<Record<string, string>>({});
  const create = useCreateReview(destinationId);
  const update = useUpdateReview(destinationId);
  const requireAuth = useRequireAuth();
  const busy = create.isPending || update.isPending;

  async function addPhoto() {
    if (photos.length >= LIMITS.REVIEW_PHOTOS_MAX) return;
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Photo access needed', 'Allow photo access in settings to attach trip photos.');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    });
    if (res.canceled || !res.assets?.[0]) return;
    const asset = res.assets[0];
    const checked = validateAvatarAsset({
      mimeType: asset.mimeType,
      fileSize: asset.fileSize,
      filename: asset.fileName,
      uri: asset.uri,
    });
    if (!checked.ok) {
      Alert.alert('Photo cannot be used', checked.error);
      return;
    }
    setPhotos((prev) => [...prev, asset.uri].slice(0, LIMITS.REVIEW_PHOTOS_MAX));
  }

  async function submit() {
    setError(null);
    if (!requireAuth({ verified: true })) return;
    const payload = {
      rating,
      comment: comment || undefined,
      photos: reviewId ? photos : photos.length > 0 ? photos : undefined,
    };
    const parsed = createReviewSchema.safeParse(payload);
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
      <View style={{ gap: t.spacing.sm }}>
        <Text variant="label">Photos (optional · up to {LIMITS.REVIEW_PHOTOS_MAX})</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.sm }}>
          {photos.map((uri, idx) => (
            <View key={`${uri}-${idx}`} style={{ position: 'relative' }}>
              <RemoteImage
                uri={uri}
                alt={`Attached photo ${idx + 1}`}
                style={{ width: 84, height: 84, borderRadius: t.radius.md }}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Remove photo ${idx + 1}`}
                onPress={() => setPhotos((prev) => prev.filter((_, i) => i !== idx))}
                style={{
                  position: 'absolute',
                  top: -6,
                  right: -6,
                  width: 24,
                  height: 24,
                  borderRadius: 12,
                  backgroundColor: t.colors.heroBg,
                  borderWidth: 1,
                  borderColor: t.colors.glassDarkBorder,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon name="close" size={14} color="heroText" />
              </Pressable>
            </View>
          ))}
          {photos.length < LIMITS.REVIEW_PHOTOS_MAX ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Add photo"
              onPress={() => void addPhoto()}
              style={({ pressed }) => ({
                width: 84,
                height: 84,
                borderRadius: t.radius.md,
                borderWidth: 1.5,
                borderColor: t.colors.border,
                backgroundColor: t.colors.surface,
                alignItems: 'center',
                justifyContent: 'center',
                gap: 4,
                opacity: pressed ? 0.75 : 1,
              })}
            >
              <Icon name="camera-outline" size={22} color="primary" />
              <Text variant="caption" color="primary">
                Add photo
              </Text>
            </Pressable>
          ) : null}
        </View>
      </View>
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
