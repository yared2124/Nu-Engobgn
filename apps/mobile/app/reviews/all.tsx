import { Stack, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Alert, FlatList, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { errorMessage } from '../../src/api/client';
import {
  Chip,
  OfflineBanner,
  QueryBoundary,
  RatingStars,
  ReviewCard,
  StateView,
  Text,
} from '../../src/components';
import { useReportReview, useReviews, useToggleReviewHelpful } from '../../src/features/reviews';
import { first } from '../../src/lib/params';
import { useRequireAuth } from '../../src/state/AuthProvider';
import { useTheme } from '../../src/theme';

export default function AllReviews() {
  const t = useTheme();
  const p = useLocalSearchParams<{ destinationId: string; name?: string }>();
  const id = first(p.destinationId)!;
  const q = useReviews(id);
  const report = useReportReview();
  const toggleHelpful = useToggleReviewHelpful(id);
  const requireAuth = useRequireAuth();
  const [sortBy, setSortBy] = useState<'helpful' | 'newest'>('helpful');
  const [photosOnly, setPhotosOnly] = useState(false);

  const rawItems = q.data?.pages.flatMap((x) => x.items) ?? [];
  const items = useMemo(() => {
    const filtered = photosOnly ? rawItems.filter((r) => r.photos.length > 0) : rawItems;
    return [...filtered].sort((a, b) =>
      sortBy === 'helpful'
        ? b.helpfulCount - a.helpfulCount || b.createdAt.localeCompare(a.createdAt)
        : b.createdAt.localeCompare(a.createdAt),
    );
  }, [rawItems, sortBy, photosOnly]);
  const head = q.data?.pages[0];

  function handleHelpful(reviewId: string) {
    if (!requireAuth()) return;
    toggleHelpful.mutate(reviewId, {
      onError: (e) => Alert.alert('Could not update vote', errorMessage(e)),
    });
  }

  function reportReview(reviewId: string) {
    if (!requireAuth()) return;
    Alert.alert('Report this review', 'Why are you reporting it?', [
      ...(['Spam or fake', 'Offensive or unsafe', 'Not about this place'] as const).map(
        (reason) => ({
          text: reason,
          onPress: () =>
            report.mutate(
              { id: reviewId, reason },
              {
                onSuccess: () => Alert.alert('Thank you', 'Our team will take a look.'),
                onError: (e) => Alert.alert('Could not report', errorMessage(e)),
              },
            ),
        }),
      ),
      { text: 'Cancel', style: 'cancel' as const },
    ]);
  }
  return (
    <SafeAreaView
      edges={['bottom', 'left', 'right']}
      style={{ flex: 1, backgroundColor: t.colors.background }}
    >
      <Stack.Screen options={{ title: first(p.name) ? `Reviews: ${first(p.name)}` : 'Reviews' }} />
      <OfflineBanner />
      <FlatList
        data={items}
        keyExtractor={(r) => r.id}
        contentContainerStyle={{ padding: t.screenPadding, gap: t.spacing.md, flexGrow: 1 }}
        onEndReached={() => q.hasNextPage && !q.isFetchingNextPage && void q.fetchNextPage()}
        ListHeaderComponent={
          head ? (
            <View style={{ gap: t.spacing.md, paddingBottom: t.spacing.sm }}>
              <View style={{ alignItems: 'center', gap: 4 }}>
                <Text variant="display">
                  {head.avgRating > 0 ? head.avgRating.toFixed(1) : 'New'}
                </Text>
                <RatingStars value={head.avgRating} size={20} />
                <Text color="textMuted">
                  {head.reviewCount} {head.reviewCount === 1 ? 'review' : 'reviews'}
                </Text>
              </View>
              <View
                style={{
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  justifyContent: 'center',
                  gap: t.spacing.sm,
                }}
              >
                <Chip
                  label="Most helpful"
                  selected={sortBy === 'helpful'}
                  onPress={() => setSortBy('helpful')}
                />
                <Chip
                  label="Newest"
                  selected={sortBy === 'newest'}
                  onPress={() => setSortBy('newest')}
                />
                <Chip
                  label="With photos"
                  icon="camera-outline"
                  selected={photosOnly}
                  onPress={() => setPhotosOnly((v) => !v)}
                />
              </View>
            </View>
          ) : undefined
        }
        ListEmptyComponent={
          <QueryBoundary
            query={q}
            isEmpty
            emptyTitle={photosOnly ? 'No photo reviews yet' : 'No reviews yet'}
            emptyBody={
              photosOnly
                ? 'Show all reviews or attach photos to your own visit.'
                : 'Be the first to share your visit.'
            }
          >
            <View />
          </QueryBoundary>
        }
        ListFooterComponent={q.isFetchingNextPage ? <StateView kind="loading" /> : undefined}
        renderItem={({ item: r }) => (
          <ReviewCard review={r} onToggleHelpful={handleHelpful} onReport={reportReview} />
        )}
      />
    </SafeAreaView>
  );
}
