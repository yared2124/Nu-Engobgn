import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, FlatList, Linking, Platform, Pressable, View, useWindowDimensions } from 'react-native';
import { errorMessage } from '../../src/api/client';
import { Banner, Button, Card, Chip, DestinationCard, DestinationMap, FavoriteButton, Icon, InfoRow, QueryBoundary, RatingStars, RemoteImage, Screen, SectionHeader, Text } from '../../src/components';
import { useDestination, useNearby } from '../../src/features/destinations';
import { StorageFullError } from '../../src/features/offline/offlineStore';
import { useDownloads } from '../../src/features/offline/hooks';
import { useDeleteReview, useReviews } from '../../src/features/reviews';
import { formatDate, formatDateTime, timeAgo } from '../../src/lib/dates';
import { confirm } from '../../src/lib/alert';
import { first } from '../../src/lib/params';
import { useRequireAuth } from '../../src/state/AuthProvider';
import { useIsOnline } from '../../src/state/NetworkProvider';
import { useTheme } from '../../src/theme';

function Gallery({ images }: { images: { url: string; alt: string | null }[] }) {
  const { width } = useWindowDimensions();
  const t = useTheme();
  const [index, setIndex] = useState(0);
  if (images.length === 0) return <RemoteImage uri={null} style={{ width, height: 240 }} />;
  return (
    <View>
      <FlatList horizontal pagingEnabled showsHorizontalScrollIndicator={false} data={images} keyExtractor={(i) => i.url} onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))} renderItem={({ item }) => <RemoteImage uri={item.url} alt={item.alt} style={{ width, height: 260 }} />} />
      {images.length > 1 ? (
        <View accessible accessibilityLabel={`Photo ${index + 1} of ${images.length}`} style={{ position: 'absolute', bottom: 10, alignSelf: 'center', flexDirection: 'row', gap: 6 }}>
          {images.map((_, i) => <View key={i} style={{ width: i === index ? 18 : 7, height: 7, borderRadius: 4, backgroundColor: i === index ? t.colors.surface : t.colors.overlay }} />)}
        </View>
      ) : null}
    </View>
  );
}

export default function DestinationScreen() {
  const t = useTheme();
  const router = useRouter();
  const id = first(useLocalSearchParams<{ id: string }>().id)!;
  const q = useDestination(id);
  const nearby = useNearby(id);
  const reviews = useReviews(id);
  const deleteReview = useDeleteReview(id);
  const requireAuth = useRequireAuth();
  const online = useIsOnline();
  const downloads = useDownloads();
  const [busy, setBusy] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const d = q.data;
  const saved = downloads.get(id);
  const reviewItems = reviews.data?.pages.flatMap((p) => p.items) ?? [];
  const mine = reviewItems.find((r) => r.isMine);
  const publicReviews = reviewItems.filter((r) => !r.isMine).slice(0, 3);

  async function toggleDownload() {
    if (saved) return confirm({ title: 'Remove offline copy?', confirmLabel: 'Remove', destructive: true, onConfirm: () => void downloads.remove(id) });
    if (!online) return Alert.alert('You are offline', 'Connect to the internet to download this guide.');
    setBusy(true);
    try {
      await downloads.download(id);
    } catch (e) {
      Alert.alert(e instanceof StorageFullError ? 'Storage is full' : 'Could not download', errorMessage(e, (e as Error).message));
    } finally {
      setBusy(false);
    }
  }
  function openInMaps() {
    if (!d || d.latitude == null || d.longitude == null) return;
    const label = encodeURIComponent(d.name);
    const url = Platform.select({ ios: `maps:0,0?q=${label}@${d.latitude},${d.longitude}`, default: `geo:${d.latitude},${d.longitude}?q=${d.latitude},${d.longitude}(${label})` });
    void Linking.openURL(url).catch(() => Alert.alert('No maps app found'));
  }

  return (
    <Screen padded={false} onRefresh={() => void q.refetch()} refreshing={q.isRefetching && !q.isPending} footer={d ? (
      <View style={{ flexDirection: 'row', gap: t.spacing.md }}>
        <View style={{ flex: 1 }}><Button label="Add to trip" variant="secondary" onPress={() => requireAuth({ returnTo: `/destination/${id}` }) && router.push({ pathname: '/trips/add-to', params: { destinationId: id } })} /></View>
        <View style={{ flex: 1 }}><Button label="Find services" onPress={() => router.push({ pathname: '/services', params: { region: d.region } })} /></View>
      </View>
    ) : undefined}>
      <Stack.Screen options={{ title: d?.name ?? '', headerRight: () => (d ? <FavoriteButton id={d.id} isFavorite={d.isFavorite} /> : null) }} />
      <QueryBoundary query={q}>
        {d ? (
          <>
            <Gallery images={d.images} />
            <View style={{ padding: t.screenPadding, gap: t.spacing.lg }}>
              {!online && saved ? <Banner kind="offline" message={`Showing your downloaded copy from ${formatDate(saved.savedAt)}. Details may have changed.`} /> : null}
              <View style={{ gap: 6 }}>
                <Text variant="title" accessibilityRole="header">{d.name}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Icon name="location-outline" size={16} color="textMuted" /><Text color="textMuted">{[d.city, d.region].filter(Boolean).join(', ')}</Text></View>
                <Pressable accessibilityRole="button" accessibilityLabel="See reviews" onPress={() => router.push({ pathname: '/reviews/all', params: { destinationId: id, name: d.name } })} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <RatingStars value={d.avgRating} showValue />
                  <Text variant="caption" color="textMuted">({d.reviewCount} {d.reviewCount === 1 ? 'review' : 'reviews'})</Text>
                </Pressable>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.sm }}>{d.categories.map((c) => <Chip key={c} label={c} />)}</View>
              </View>

              <View style={{ gap: t.spacing.sm }}>
                <Text numberOfLines={expanded ? undefined : 4}>{d.description}</Text>
                <Button label={expanded ? 'Show less' : 'Read more'} variant="ghost" fullWidth={false} onPress={() => setExpanded((e) => !e)} />
              </View>

              <Card style={{ gap: t.spacing.lg }}>
                <Text variant="heading" accessibilityRole="header">Visitor information</Text>
                <InfoRow icon="sunny-outline" label="Best season" value={d.bestSeason} />
                <InfoRow icon="ticket-outline" label="Entry fee" value={d.entryFeeNote} />
                <InfoRow icon="time-outline" label="Opening hours" value={d.openingHoursNote} />
                <InfoRow icon="accessibility-outline" label="Accessibility" value={d.accessibilityNote} />
                <InfoRow icon="alert-circle-outline" label="Good to know" value={d.advisoryNote} />
                <Text variant="caption" color="textMuted">Last verified: {formatDate(d.lastVerifiedAt) || 'not yet verified'}. Hours, fees and conditions can change. Confirm locally before you travel.</Text>
              </Card>

              {d.attractions.length > 0 ? (
                <View style={{ gap: t.spacing.sm }}>
                  <SectionHeader title="Attractions" />
                  {d.attractions.map((a) => (
                    <Card key={a.id} style={{ gap: 2 }}><Text variant="subheading">{a.name}</Text>{a.description ? <Text variant="caption" color="textMuted">{a.description}</Text> : null}</Card>
                  ))}
                </View>
              ) : null}

              {d.latitude != null && d.longitude != null ? (
                <View style={{ gap: t.spacing.sm }}>
                  <SectionHeader title="Location" actionLabel="Open in Maps" onAction={openInMaps} />
                  <DestinationMap single points={[{ id: d.id, title: d.name, latitude: d.latitude, longitude: d.longitude }]} style={{ height: 180 }} />
                </View>
              ) : null}

              <View style={{ gap: t.spacing.sm }}>
                <SectionHeader title="Offline guide" />
                <Card style={{ gap: t.spacing.sm }}>
                  <Text color="textMuted">{saved ? `Downloaded ${timeAgo(saved.savedAt)} (${formatDateTime(saved.savedAt)}). It refreshes when you are on Wi-Fi.` : 'Save this guide to read it without a connection.'}</Text>
                  <Button label={saved ? 'Downloaded. Tap to remove' : 'Download for offline'} variant={saved ? 'secondary' : 'primary'} loading={busy} onPress={() => void toggleDownload()} leading={<Icon name={saved ? 'checkmark-circle' : 'cloud-download-outline'} size={20} color={saved ? 'primary' : 'textOnPrimary'} />} />
                </Card>
              </View>

              <View style={{ gap: t.spacing.sm }}>
                <SectionHeader title="Reviews" actionLabel={d.reviewCount > 3 ? 'See all' : undefined} onAction={() => router.push({ pathname: '/reviews/all', params: { destinationId: id, name: d.name } })} />
                {mine ? (
                  <Card style={{ gap: 6, borderColor: t.colors.primary }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text variant="label" color="primary">Your review</Text><Text variant="caption" color="textMuted">{mine.status === 'PENDING' ? 'Waiting for moderation' : mine.status === 'HIDDEN' ? 'Hidden' : 'Published'}</Text></View>
                    <RatingStars value={mine.rating} />
                    {mine.comment ? <Text>{mine.comment}</Text> : null}
                    <View style={{ flexDirection: 'row', gap: t.spacing.sm }}>
                      <Button label="Edit" variant="secondary" fullWidth={false} onPress={() => router.push({ pathname: '/reviews/new', params: { destinationId: id, name: d.name, reviewId: mine.id, rating: String(mine.rating), comment: mine.comment ?? '' } })} />
                      <Button label="Delete" variant="ghost" fullWidth={false} onPress={() => confirm({ title: 'Delete your review?', confirmLabel: 'Delete', destructive: true, onConfirm: () => deleteReview.mutate(mine.id, { onError: (e) => Alert.alert('Could not delete', errorMessage(e)) }) })} />
                    </View>
                  </Card>
                ) : (
                  <Button label="Write a review" variant="secondary" onPress={() => requireAuth({ verified: true, returnTo: `/destination/${id}` }) && router.push({ pathname: '/reviews/new', params: { destinationId: id, name: d.name } })} leading={<Icon name="create-outline" size={20} color="primary" />} />
                )}
                {publicReviews.length === 0 && !mine ? <Text color="textMuted">No reviews yet. Be the first to share your visit.</Text> : null}
                {publicReviews.map((r) => (
                  <Card key={r.id} style={{ gap: 4 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text variant="label">{r.authorName}</Text><Text variant="caption" color="textMuted">{timeAgo(r.createdAt)}</Text></View>
                    <RatingStars value={r.rating} size={14} />
                    {r.comment ? <Text>{r.comment}</Text> : null}
                  </Card>
                ))}
              </View>

              {(nearby.data ?? []).length > 0 ? (
                <View style={{ gap: t.spacing.sm }}>
                  <SectionHeader title="Nearby places" />
                  {nearby.data!.slice(0, 3).map((n) => <DestinationCard key={n.id} d={n} />)}
                </View>
              ) : null}
            </View>
          </>
        ) : null}
      </QueryBoundary>
    </Screen>
  );
}
