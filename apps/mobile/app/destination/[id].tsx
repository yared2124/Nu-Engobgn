import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useRef, useState } from 'react';
import { Alert, FlatList, Pressable, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { errorMessage } from '../../src/api/client';
import {
  Banner,
  Button,
  Card,
  Chip,
  DestinationCard,
  DestinationMap,
  Icon,
  InfoRow,
  PhotoScrim,
  QueryBoundary,
  RatingStars,
  RemoteImage,
  Screen,
  SectionHeader,
  Segmented,
  Text,
  type IconName,
} from '../../src/components';
import { useDestination, useNearby, useToggleFavorite } from '../../src/features/destinations';
import {
  ETHIOPIA_TRAVEL_ESSENTIALS,
  formatElevation,
  getClimateAlert,
} from '../../src/features/destinationTips';
import { useDownloads } from '../../src/features/offline/hooks';
import { StorageFullError, saveGuide } from '../../src/features/offline/offlineStore';
import { useDeleteReview, useReviews } from '../../src/features/reviews';
import { useDistanceFromMe } from '../../src/features/useDistanceFromMe';
import { confirm } from '../../src/lib/alert';
import { formatDate, formatDateTime, timeAgo } from '../../src/lib/dates';
import { formatDistance } from '../../src/lib/format';
import { openDirections } from '../../src/lib/maps';
import { first } from '../../src/lib/params';
import { useRequireAuth } from '../../src/state/AuthProvider';
import { useIsOnline } from '../../src/state/NetworkProvider';
import { useSettings } from '../../src/state/SettingsProvider';
import { useTheme } from '../../src/theme';

type DetailTab = 'overview' | 'info' | 'reviews';

function HeroGallery({
  images,
  name,
  locationText,
  highlightNote,
}: {
  images: { url: string; alt: string | null }[];
  name: string;
  locationText: string;
  highlightNote?: string | null;
}) {
  const { width } = useWindowDimensions();
  const t = useTheme();
  const listRef = useRef<FlatList<{ url: string; alt: string | null }>>(null);
  const [index, setIndex] = useState(0);

  const jumpTo = (i: number) => {
    setIndex(i);
    listRef.current?.scrollToIndex({ index: i, animated: true });
  };

  const thumbLimit = 3;
  const extraCount = Math.max(images.length - thumbLimit, 0);

  return (
    <View style={{ width, height: 396, backgroundColor: t.colors.heroBg }}>
      {images.length === 0 ? (
        <RemoteImage uri={null} style={{ width, height: 396 }} />
      ) : (
        <FlatList
          ref={listRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          data={images}
          keyExtractor={(i) => i.url}
          onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
          renderItem={({ item }) => (
            <RemoteImage uri={item.url} alt={item.alt} style={{ width, height: 396 }} />
          )}
        />
      )}

      <PhotoScrim height={200} intensity={0.78} />

      {/* Right-side vertical thumbnail preview strip (matching Screen 3) */}
      {images.length > 1 ? (
        <View
          style={{
            position: 'absolute',
            right: t.screenPadding,
            bottom: 44,
            gap: 8,
            alignItems: 'center',
          }}
        >
          {images.slice(0, thumbLimit).map((img, i) => {
            const active = i === index;
            return (
              <Pressable
                key={img.url}
                accessibilityRole="button"
                accessibilityLabel={`Show photo ${i + 1}`}
                onPress={() => jumpTo(i)}
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 12,
                  overflow: 'hidden',
                  borderWidth: 2,
                  borderColor: active ? t.colors.primaryVibrant : 'rgba(255, 255, 255, 0.72)',
                  backgroundColor: t.colors.heroBg,
                }}
              >
                <RemoteImage
                  uri={img.url}
                  alt={img.alt}
                  style={{ width: '100%', height: '100%' }}
                />
              </Pressable>
            );
          })}
          {extraCount > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`View ${extraCount} more photos`}
              onPress={() => jumpTo(Math.min(index + 1, images.length - 1))}
              style={{
                width: 48,
                height: 44,
                borderRadius: 12,
                backgroundColor: t.colors.primarySoft,
                borderWidth: 1.5,
                borderColor: 'rgba(255, 255, 255, 0.78)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text variant="label" style={{ color: t.colors.primaryOnSoft, fontSize: 13 }}>
                +{extraCount}
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {/* Bottom-left hero title & location overlay */}
      <View
        style={{
          position: 'absolute',
          left: t.screenPadding,
          right: images.length > 1 ? 82 : t.screenPadding,
          bottom: 44,
          gap: 5,
        }}
      >
        <Text
          variant="title"
          accessibilityRole="header"
          numberOfLines={2}
          style={{ color: t.colors.onMedia, fontSize: 27, lineHeight: 33, letterSpacing: -0.4 }}
        >
          {name}
        </Text>
        {locationText ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <Icon name="location-outline" size={15} color="heroText" />
            <Text
              variant="caption"
              numberOfLines={1}
              style={{ color: t.colors.onMedia, opacity: 0.92 }}
            >
              {locationText}
            </Text>
          </View>
        ) : null}
        {highlightNote ? (
          <Text
            variant="subheading"
            numberOfLines={1}
            style={{ color: t.colors.onMedia, marginTop: 2 }}
          >
            {highlightNote}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

function MetricTile({ icon, value, label }: { icon: IconName; value: string; label: string }) {
  const t = useTheme();
  return (
    <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <View
        style={{
          width: 38,
          height: 38,
          borderRadius: 19,
          backgroundColor: t.colors.primarySoft,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon name={icon} size={18} color="primary" />
      </View>
      <View style={{ flex: 1 }}>
        <Text variant="label" numberOfLines={1} style={{ fontSize: 13, lineHeight: 17 }}>
          {value}
        </Text>
        <Text
          variant="caption"
          color="textMuted"
          numberOfLines={1}
          style={{ fontSize: 11, lineHeight: 15 }}
        >
          {label}
        </Text>
      </View>
    </View>
  );
}

export default function DestinationScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const id = first(useLocalSearchParams<{ id: string }>().id)!;
  const q = useDestination(id);
  const nearby = useNearby(id);
  const reviews = useReviews(id);
  const deleteReview = useDeleteReview(id);
  const toggleFavorite = useToggleFavorite();
  const requireAuth = useRequireAuth();
  const online = useIsOnline();
  const downloads = useDownloads();
  const { settings } = useSettings();
  const [busy, setBusy] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [tab, setTab] = useState<DetailTab>('overview');
  const d = q.data;
  const saved = downloads.get(id);
  const reviewItems = reviews.data?.pages.flatMap((p) => p.items) ?? [];
  const mine = reviewItems.find((r) => r.isMine);
  const publicReviews = reviewItems.filter((r) => !r.isMine).slice(0, 4);

  async function toggleDownload() {
    if (saved) {
      return confirm({
        title: 'Remove offline copy?',
        confirmLabel: 'Remove',
        destructive: true,
        onConfirm: () => void downloads.remove(id),
      });
    }
    if (!online)
      return Alert.alert('You are offline', 'Connect to the internet to download this guide.');
    setBusy(true);
    try {
      await downloads.download(id);
    } catch (e) {
      Alert.alert(
        e instanceof StorageFullError ? 'Storage is full' : 'Could not download',
        errorMessage(e, (e as Error).message),
      );
    } finally {
      setBusy(false);
    }
  }

  function handleFavoritePill() {
    if (!d) return;
    if (!requireAuth()) return;
    if (!online) return Alert.alert('You are offline', 'Saving places needs a connection.');
    toggleFavorite.mutate(
      { id: d.id, makeFavorite: !d.isFavorite },
      {
        onSuccess: () => {
          if (!d.isFavorite && settings.downloadAllSaved) void saveGuide(d.id).catch(() => {});
        },
        onError: (e) => Alert.alert('Could not update saved places', errorMessage(e)),
      },
    );
  }

  const { distanceKm: liveDistanceKm, requestDistance } = useDistanceFromMe(
    d?.latitude,
    d?.longitude,
  );
  const effectiveDistanceKm = d?.distanceKm ?? liveDistanceKm;

  function openInMaps() {
    if (!d || d.latitude == null || d.longitude == null) return;
    void openDirections(d.latitude, d.longitude, d.name);
  }

  const baseLocation = d ? [d.city, d.region].filter(Boolean).join(', ') : '';
  const locationText =
    effectiveDistanceKm != null
      ? `${baseLocation} · ${formatDistance(effectiveDistanceKm)} away`
      : baseLocation;
  const elevationLabel = d ? formatElevation(d.elevationMeters) : null;
  const climateAlert = d ? getClimateAlert(d.elevationMeters) : null;
  const hasKnowBeforeYouGo = Boolean(
    d && (d.climateNote || d.etiquetteNote || d.entryFeeNote || d.elevationMeters != null),
  );

  return (
    <Screen
      padded={false}
      edges={['bottom', 'left', 'right']}
      onRefresh={() => void q.refetch()}
      refreshing={q.isRefetching && !q.isPending}
      overlayHeader={
        <View
          pointerEvents="box-none"
          style={{
            paddingTop: Math.max(insets.top, 12) + 8,
            paddingHorizontal: t.screenPadding,
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={() => router.back()}
            style={({ pressed }) => ({
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: t.colors.glassDark,
              borderWidth: 1,
              borderColor: t.colors.glassDarkBorder,
              alignItems: 'center',
              justifyContent: 'center',
              transform: [{ scale: pressed ? 0.94 : 1 }],
            })}
          >
            <Icon name="chevron-back" size={22} color="heroText" />
          </Pressable>

          {d ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={saved ? 'Remove offline guide' : 'Download offline guide'}
              onPress={() => void toggleDownload()}
              style={({ pressed }) => ({
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: saved ? t.colors.primary : t.colors.glassDark,
                borderWidth: 1,
                borderColor: saved ? t.colors.primary : t.colors.glassDarkBorder,
                alignItems: 'center',
                justifyContent: 'center',
                transform: [{ scale: pressed ? 0.94 : 1 }],
              })}
            >
              <Icon
                name={saved ? 'cloud-done-outline' : 'cloud-download-outline'}
                size={20}
                color="heroText"
              />
            </Pressable>
          ) : null}
        </View>
      }
      footer={
        d ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.md }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Add to trip"
              onPress={() =>
                requireAuth({ returnTo: `/destination/${id}` }) &&
                router.push({ pathname: '/trips/add-to', params: { destinationId: id } })
              }
              style={({ pressed }) => [
                {
                  width: 52,
                  height: 52,
                  borderRadius: 26,
                  backgroundColor: pressed ? t.colors.primaryPressed : t.colors.primary,
                  alignItems: 'center',
                  justifyContent: 'center',
                  transform: [{ scale: pressed ? 0.95 : 1 }],
                },
                t.mode === 'light' ? t.elevation.card : null,
              ]}
            >
              <Icon name="map-outline" size={22} color="textOnPrimary" />
            </Pressable>
            <View style={{ flex: 1 }}>
              <Button
                label="Find Services & Book"
                onPress={() => router.push({ pathname: '/services', params: { region: d.region } })}
              />
            </View>
          </View>
        ) : undefined
      }
    >
      <Stack.Screen options={{ headerShown: false }} />
      <QueryBoundary query={q}>
        {d ? (
          <>
            <HeroGallery
              images={d.images}
              name={d.name}
              locationText={locationText}
              highlightNote={d.entryFeeNote ?? d.bestSeason}
            />

            {/* Overlapping rounded sheet matching Screen 3 */}
            <View
              style={[
                {
                  marginTop: -28,
                  borderTopLeftRadius: t.radius.xl + 2,
                  borderTopRightRadius: t.radius.xl + 2,
                  backgroundColor: t.colors.surface,
                  paddingHorizontal: t.screenPadding,
                  paddingTop: t.spacing.md,
                  paddingBottom: t.spacing.xxl,
                  gap: t.spacing.lg,
                },
                t.mode === 'light' ? t.elevation.sheet : null,
              ]}
            >
              {/* Centered Sheet Drag Handle */}
              <View
                style={{
                  alignSelf: 'center',
                  width: 44,
                  height: 5,
                  borderRadius: 3,
                  backgroundColor: t.colors.border,
                }}
              />

              {!online && saved ? (
                <Banner
                  kind="offline"
                  message={`Showing your downloaded copy from ${formatDate(saved.savedAt)}. Details may have changed.`}
                />
              ) : null}

              {/* Sheet Header + Floating Save Pill */}
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  gap: t.spacing.md,
                }}
              >
                <View style={{ flex: 1, gap: 4 }}>
                  <Text variant="heading" style={{ fontSize: 19, lineHeight: 25 }}>
                    {d.name}
                  </Text>
                  {d.summary ? (
                    <Text variant="caption" color="textMuted" numberOfLines={2}>
                      {d.summary}
                    </Text>
                  ) : null}
                </View>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={d.isFavorite ? 'Remove from saved places' : 'Save this place'}
                  accessibilityState={{ selected: d.isFavorite }}
                  onPress={handleFavoritePill}
                  style={({ pressed }) => [
                    {
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 6,
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      borderRadius: t.radius.full,
                      backgroundColor: d.isFavorite ? t.colors.accentSoft : t.colors.background,
                      borderWidth: 1,
                      borderColor: d.isFavorite ? t.colors.accentSoft : t.colors.border,
                      transform: [{ scale: pressed ? 0.95 : 1 }],
                    },
                    t.mode === 'light' ? t.elevation.subtle : null,
                  ]}
                >
                  <Icon
                    name={d.isFavorite ? 'heart' : 'heart-outline'}
                    size={17}
                    color={d.isFavorite ? 'accent' : 'textMuted'}
                  />
                  <Text
                    variant="label"
                    style={{
                      fontSize: 12,
                      color: d.isFavorite ? t.colors.accentText : t.colors.text,
                    }}
                  >
                    {d.isFavorite ? 'Saved' : 'Save'}
                  </Text>
                </Pressable>
              </View>

              {/* Explorer Trust / Rating Bar */}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="See reviews"
                onPress={() =>
                  router.push({
                    pathname: '/reviews/all',
                    params: { destinationId: id, name: d.name },
                  })
                }
                style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  {['A', 'M', 'S'].map((letter, idx) => (
                    <View
                      key={letter}
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: 14,
                        marginLeft: idx === 0 ? 0 : -8,
                        backgroundColor:
                          idx === 0
                            ? t.colors.primary
                            : idx === 1
                              ? t.colors.heroBg
                              : t.colors.primarySoft,
                        borderWidth: 2,
                        borderColor: t.colors.surface,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Text
                        variant="caption"
                        style={{
                          fontSize: 10,
                          lineHeight: 13,
                          color: idx === 2 ? t.colors.primaryOnSoft : t.colors.onMedia,
                        }}
                      >
                        {letter}
                      </Text>
                    </View>
                  ))}
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, flex: 1 }}>
                  <Icon name="star" size={15} color="highlight" />
                  <Text variant="label" style={{ fontSize: 13 }}>
                    {d.avgRating > 0 ? d.avgRating.toFixed(1) : 'New'}
                  </Text>
                  <Text
                    variant="caption"
                    color="textMuted"
                    numberOfLines={1}
                    style={{ flexShrink: 1 }}
                  >
                    | Trusted by {d.reviewCount > 0 ? `${d.reviewCount} Explorers` : 'Nu Engobgn'}
                  </Text>
                </View>
                <Icon name="chevron-forward" size={16} color="textMuted" />
              </Pressable>

              {/* Green-Underlined Tabs (Overview | Visitor Info | Reviews & Map) */}
              <Segmented
                variant="underline"
                value={tab}
                onChange={setTab}
                options={[
                  { value: 'overview', label: 'Overview' },
                  { value: 'info', label: 'Visitor Info' },
                  { value: 'reviews', label: 'Reviews & Map' },
                ]}
              />

              {tab === 'overview' ? (
                <View style={{ gap: t.spacing.xl - 4 }}>
                  {d.latitude != null && d.longitude != null ? (
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.sm }}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Get directions"
                        onPress={openInMaps}
                        style={({ pressed }) => ({
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 6,
                          paddingHorizontal: 14,
                          paddingVertical: 9,
                          borderRadius: t.radius.full,
                          backgroundColor: t.colors.primarySoft,
                          transform: [{ scale: pressed ? 0.96 : 1 }],
                        })}
                      >
                        <Icon name="navigate-outline" size={16} color="primary" />
                        <Text variant="label" style={{ color: t.colors.primaryOnSoft }}>
                          Get directions
                        </Text>
                      </Pressable>
                      {effectiveDistanceKm != null ? (
                        <View
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 6,
                            paddingHorizontal: 12,
                            paddingVertical: 9,
                            borderRadius: t.radius.full,
                            backgroundColor: t.colors.background,
                            borderWidth: 1,
                            borderColor: t.colors.border,
                          }}
                        >
                          <Icon name="locate-outline" size={15} color="textMuted" />
                          <Text variant="caption" color="textMuted">
                            {formatDistance(effectiveDistanceKm)} away
                          </Text>
                        </View>
                      ) : (
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel="Distance from me"
                          onPress={() => void requestDistance()}
                          style={({ pressed }) => ({
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 6,
                            paddingHorizontal: 12,
                            paddingVertical: 9,
                            borderRadius: t.radius.full,
                            backgroundColor: t.colors.background,
                            borderWidth: 1,
                            borderColor: t.colors.border,
                            transform: [{ scale: pressed ? 0.96 : 1 }],
                          })}
                        >
                          <Icon name="locate-outline" size={15} color="primary" />
                          <Text variant="label" color="primary">
                            Distance from me
                          </Text>
                        </Pressable>
                      )}
                    </View>
                  ) : null}

                  {/* 3 Quick Metric Chips (Soft Mint Circular Icons) */}
                  <View style={{ flexDirection: 'row', gap: t.spacing.sm }}>
                    <MetricTile
                      icon="sunny-outline"
                      value={d.bestSeason ? d.bestSeason.split(/[,.(]/)[0]!.trim() : 'Year-round'}
                      label="Best Season"
                    />
                    <MetricTile
                      icon="trending-up-outline"
                      value={
                        elevationLabel ??
                        (d.attractions.length > 0 ? `${d.attractions.length} Sites` : d.region)
                      }
                      label={
                        d.elevationMeters != null
                          ? 'Altitude'
                          : d.attractions.length > 0
                            ? 'Attractions'
                            : 'Region'
                      }
                    />
                    <MetricTile
                      icon="calendar-outline"
                      value={
                        d.recommendedDuration ??
                        (d.openingHoursNote
                          ? d.openingHoursNote.split(/[,.(]/)[0]!.trim()
                          : 'Open Daily')
                      }
                      label={d.recommendedDuration ? 'Ideal Stay' : 'Hours'}
                    />
                  </View>

                  {/* Description */}
                  <View style={{ gap: t.spacing.xs }}>
                    <Text variant="heading" style={{ fontSize: 17 }}>
                      Description
                    </Text>
                    <Text color="textMuted" numberOfLines={expanded ? undefined : 4}>
                      {d.description}
                    </Text>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => setExpanded((e) => !e)}
                      style={{ alignSelf: 'flex-start', paddingVertical: 4 }}
                    >
                      <Text variant="label" color="primary">
                        {expanded ? 'Show less' : 'Read more...'}
                      </Text>
                    </Pressable>
                  </View>

                  {d.categories.length > 0 ? (
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.sm }}>
                      {d.categories.map((c) => (
                        <Chip key={c} label={c} />
                      ))}
                    </View>
                  ) : null}

                  {hasKnowBeforeYouGo ? (
                    <Card style={{ gap: t.spacing.md, backgroundColor: t.colors.background }}>
                      <SectionHeader
                        title="Know before you go"
                        actionLabel="Full guide"
                        onAction={() => setTab('info')}
                      />
                      {climateAlert ? (
                        <Banner
                          kind={climateAlert.kind}
                          title={climateAlert.title}
                          message={climateAlert.message}
                        />
                      ) : null}
                      <InfoRow
                        icon="thermometer-outline"
                        label="Climate & packing"
                        value={d.climateNote}
                      />
                      <InfoRow
                        icon="people-outline"
                        label="Cultural etiquette"
                        value={d.etiquetteNote}
                      />
                      <InfoRow icon="ticket-outline" label="Entry fee" value={d.entryFeeNote} />
                    </Card>
                  ) : null}

                  {d.attractions.length > 0 ? (
                    <View style={{ gap: t.spacing.md }}>
                      <SectionHeader title="Highlights" subtitle="Inside this destination" />
                      {d.attractions.map((a) => (
                        <Card key={a.id} style={{ gap: 4, backgroundColor: t.colors.background }}>
                          <Text variant="subheading">{a.name}</Text>
                          {a.description ? (
                            <Text variant="caption" color="textMuted">
                              {a.description}
                            </Text>
                          ) : null}
                        </Card>
                      ))}
                    </View>
                  ) : null}

                  {(nearby.data ?? []).length > 0 ? (
                    <View style={{ gap: t.spacing.md }}>
                      <SectionHeader
                        title="Nearby places"
                        subtitle="More destinations in the area"
                      />
                      {nearby.data!.slice(0, 3).map((n) => (
                        <DestinationCard key={n.id} d={n} />
                      ))}
                    </View>
                  ) : null}
                </View>
              ) : null}

              {tab === 'info' ? (
                <View style={{ gap: t.spacing.lg }}>
                  {climateAlert ? (
                    <Banner
                      kind={climateAlert.kind}
                      title={climateAlert.title}
                      message={climateAlert.message}
                    />
                  ) : null}
                  <Card style={{ gap: t.spacing.lg, backgroundColor: t.colors.background }}>
                    <Text variant="heading" accessibilityRole="header">
                      Know before you go
                    </Text>
                    <InfoRow icon="sunny-outline" label="Best season" value={d.bestSeason} />
                    <InfoRow
                      icon="calendar-outline"
                      label="Recommended stay"
                      value={d.recommendedDuration}
                    />
                    <InfoRow icon="trending-up-outline" label="Elevation" value={elevationLabel} />
                    <InfoRow
                      icon="thermometer-outline"
                      label="Climate & packing"
                      value={d.climateNote}
                    />
                    <InfoRow icon="ticket-outline" label="Entry fee" value={d.entryFeeNote} />
                    <InfoRow icon="time-outline" label="Opening hours" value={d.openingHoursNote} />
                    <InfoRow
                      icon="people-outline"
                      label="Cultural etiquette"
                      value={d.etiquetteNote}
                    />
                    <InfoRow
                      icon="accessibility-outline"
                      label="Accessibility"
                      value={d.accessibilityNote}
                    />
                    <InfoRow
                      icon="alert-circle-outline"
                      label="Good to know"
                      value={d.advisoryNote}
                    />
                    <Text variant="caption" color="textMuted">
                      Last verified: {formatDate(d.lastVerifiedAt) || 'not yet verified'}. Hours,
                      fees and conditions can change. Confirm locally before you travel.
                    </Text>
                  </Card>

                  <Card style={{ gap: t.spacing.lg, backgroundColor: t.colors.background }}>
                    <Text variant="subheading">Ethiopia essentials</Text>
                    {ETHIOPIA_TRAVEL_ESSENTIALS.map((tip) => (
                      <InfoRow
                        key={tip.label}
                        icon={tip.icon}
                        label={tip.label}
                        value={tip.value}
                      />
                    ))}
                  </Card>

                  <Card style={{ gap: t.spacing.md, backgroundColor: t.colors.background }}>
                    <Text variant="subheading">Offline guide</Text>
                    <Text color="textMuted">
                      {saved
                        ? `Downloaded ${timeAgo(saved.savedAt)} (${formatDateTime(saved.savedAt)}). It refreshes when you are on Wi-Fi.`
                        : 'Save this guide to read it without a connection.'}
                    </Text>
                    <Button
                      label={saved ? 'Downloaded · Tap to remove' : 'Download for offline'}
                      variant={saved ? 'secondary' : 'primary'}
                      loading={busy}
                      onPress={() => void toggleDownload()}
                      leading={
                        <Icon
                          name={saved ? 'checkmark-circle' : 'cloud-download-outline'}
                          size={20}
                          color={saved ? 'primary' : 'textOnPrimary'}
                        />
                      }
                    />
                  </Card>
                </View>
              ) : null}

              {tab === 'reviews' ? (
                <View style={{ gap: t.spacing.lg }}>
                  {d.latitude != null && d.longitude != null ? (
                    <View style={{ gap: t.spacing.sm }}>
                      <SectionHeader
                        title="Location"
                        actionLabel="Get directions"
                        onAction={openInMaps}
                      />
                      <View
                        style={{
                          borderRadius: t.radius.lg,
                          overflow: 'hidden',
                          borderWidth: 1,
                          borderColor: t.colors.border,
                        }}
                      >
                        <DestinationMap
                          single
                          points={[
                            {
                              id: d.id,
                              title: d.name,
                              latitude: d.latitude,
                              longitude: d.longitude,
                            },
                          ]}
                          style={{ height: 196 }}
                        />
                      </View>
                    </View>
                  ) : null}

                  <View style={{ gap: t.spacing.md }}>
                    <SectionHeader
                      title="Reviews"
                      actionLabel={d.reviewCount > 3 ? 'See all' : undefined}
                      onAction={() =>
                        router.push({
                          pathname: '/reviews/all',
                          params: { destinationId: id, name: d.name },
                        })
                      }
                    />
                    {mine ? (
                      <Card
                        style={{
                          gap: 8,
                          borderColor: t.colors.primary,
                          borderWidth: 1.5,
                          backgroundColor: t.colors.background,
                        }}
                      >
                        <View
                          style={{
                            flexDirection: 'row',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                          }}
                        >
                          <Text variant="label" color="primary">
                            Your review
                          </Text>
                          <Text variant="caption" color="textMuted">
                            {mine.status === 'PENDING'
                              ? 'Waiting for moderation'
                              : mine.status === 'HIDDEN'
                                ? 'Hidden'
                                : 'Published'}
                          </Text>
                        </View>
                        <RatingStars value={mine.rating} />
                        {mine.comment ? <Text>{mine.comment}</Text> : null}
                        <View style={{ flexDirection: 'row', gap: t.spacing.sm }}>
                          <Button
                            label="Edit"
                            variant="secondary"
                            fullWidth={false}
                            onPress={() =>
                              router.push({
                                pathname: '/reviews/new',
                                params: {
                                  destinationId: id,
                                  name: d.name,
                                  reviewId: mine.id,
                                  rating: String(mine.rating),
                                  comment: mine.comment ?? '',
                                },
                              })
                            }
                          />
                          <Button
                            label="Delete"
                            variant="ghost"
                            fullWidth={false}
                            onPress={() =>
                              confirm({
                                title: 'Delete your review?',
                                confirmLabel: 'Delete',
                                destructive: true,
                                onConfirm: () =>
                                  deleteReview.mutate(mine.id, {
                                    onError: (e) =>
                                      Alert.alert('Could not delete', errorMessage(e)),
                                  }),
                              })
                            }
                          />
                        </View>
                      </Card>
                    ) : (
                      <Button
                        label="Write a review"
                        variant="secondary"
                        onPress={() =>
                          requireAuth({ verified: true, returnTo: `/destination/${id}` }) &&
                          router.push({
                            pathname: '/reviews/new',
                            params: { destinationId: id, name: d.name },
                          })
                        }
                        leading={<Icon name="create-outline" size={20} color="primary" />}
                      />
                    )}
                    {publicReviews.length === 0 && !mine ? (
                      <Text color="textMuted">
                        No reviews yet. Be the first to share your visit.
                      </Text>
                    ) : null}
                    {publicReviews.map((r) => (
                      <Card key={r.id} style={{ gap: 8, backgroundColor: t.colors.background }}>
                        <View
                          style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm }}
                        >
                          <View
                            style={{
                              width: 36,
                              height: 36,
                              borderRadius: 18,
                              backgroundColor: t.colors.primarySoft,
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            <Text variant="label" color="primaryOnSoft">
                              {r.authorName.trim().charAt(0).toUpperCase()}
                            </Text>
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text variant="label">{r.authorName}</Text>
                            <Text variant="caption" color="textMuted">
                              {timeAgo(r.createdAt)}
                            </Text>
                          </View>
                          <RatingStars value={r.rating} size={14} />
                        </View>
                        {r.comment ? <Text>{r.comment}</Text> : null}
                      </Card>
                    ))}
                  </View>
                </View>
              ) : null}
            </View>
          </>
        ) : null}
      </QueryBoundary>
    </Screen>
  );
}
