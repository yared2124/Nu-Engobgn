import { Stack, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { Alert, FlatList, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { errorMessage } from '../../src/api/client';
import {
  Button,
  Card,
  OfflineBanner,
  QueryBoundary,
  RatingStars,
  StateView,
  Text,
} from '../../src/components';
import { useReportReview, useReviews } from '../../src/features/reviews';
import { timeAgo } from '../../src/lib/dates';
import { first } from '../../src/lib/params';
import { useRequireAuth } from '../../src/state/AuthProvider';
import { useTheme } from '../../src/theme';

export default function AllReviews() {
  const t = useTheme();
  const p = useLocalSearchParams<{ destinationId: string; name?: string }>();
  const id = first(p.destinationId)!;
  const q = useReviews(id);
  const report = useReportReview();
  const requireAuth = useRequireAuth();
  const items = q.data?.pages.flatMap((x) => x.items) ?? [];
  const head = q.data?.pages[0];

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
            <View style={{ alignItems: 'center', gap: 4, paddingBottom: t.spacing.md }}>
              <Text variant="display">
                {head.avgRating > 0 ? head.avgRating.toFixed(1) : 'New'}
              </Text>
              <RatingStars value={head.avgRating} size={20} />
              <Text color="textMuted">
                {head.reviewCount} {head.reviewCount === 1 ? 'review' : 'reviews'}
              </Text>
            </View>
          ) : undefined
        }
        ListEmptyComponent={
          <QueryBoundary
            query={q}
            isEmpty
            emptyTitle="No reviews yet"
            emptyBody="Be the first to share your visit."
          >
            <View />
          </QueryBoundary>
        }
        ListFooterComponent={q.isFetchingNextPage ? <StateView kind="loading" /> : undefined}
        renderItem={({ item: r }) => (
          <Card style={{ gap: 4 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text variant="label">{r.isMine ? 'You' : r.authorName}</Text>
              <Text variant="caption" color="textMuted">
                {timeAgo(r.createdAt)}
              </Text>
            </View>
            <RatingStars value={r.rating} size={14} />
            {r.comment ? <Text>{r.comment}</Text> : null}
            {r.status !== 'PUBLISHED' ? (
              <Text variant="caption" color="accentText">
                {r.status === 'PENDING' ? 'Waiting for moderation' : 'Hidden'}
              </Text>
            ) : null}
            {!r.isMine ? (
              <Button
                label="Report"
                variant="ghost"
                fullWidth={false}
                onPress={() => reportReview(r.id)}
              />
            ) : null}
          </Card>
        )}
      />
    </SafeAreaView>
  );
}
