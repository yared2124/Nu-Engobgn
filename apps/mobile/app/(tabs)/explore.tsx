import * as Location from 'expo-location';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Chip,
  DestinationCard,
  DestinationMap,
  Icon,
  OfflineBanner,
  QueryBoundary,
  Segmented,
  StateView,
  Text,
} from '../../src/components';
import { flatten, useCategories, useDestinations } from '../../src/features/destinations';
import { DEFAULT_FILTERS, FilterSheet, type Filters } from '../../src/features/explore/FilterSheet';
import { first } from '../../src/lib/params';
import { useTheme } from '../../src/theme';

export default function Explore() {
  const t = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ category?: string; q?: string; focus?: string }>();
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [text, setText] = useState(first(params.q) ?? '');
  const [q, setQ] = useState(first(params.q) ?? '');
  const [category, setCategory] = useState<string | undefined>(first(params.category));
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [sheet, setSheet] = useState(false);
  const [view, setView] = useState<'list' | 'map'>('list');
  const [loc, setLoc] = useState<{ lat: number; lng: number } | null>(null);
  const categories = useCategories();

  useEffect(() => {
    setCategory(first(params.category));
  }, [params.category]);
  useEffect(() => {
    if (first(params.focus)) setTimeout(() => inputRef.current?.focus(), 250);
  }, [params.focus]);
  useEffect(() => {
    const id = setTimeout(() => setQ(text.trim()), 350);
    return () => clearTimeout(id);
  }, [text]); // debounce

  const query = useMemo(
    () => ({
      q: q || undefined,
      category,
      region: filters.region,
      minRating: filters.minRating,
      sort: filters.sort === 'rating' && q ? ('relevance' as const) : filters.sort,
      ...(loc ? { lat: loc.lat, lng: loc.lng } : {}),
    }),
    [q, category, filters, loc],
  );

  const list = useDestinations({ ...query, limit: 20 }, view === 'list');
  const map = useDestinations({ ...query, limit: 50 }, view === 'map');
  const items = flatten(list.data);
  const mapPoints = flatten(map.data)
    .filter((d) => d.latitude != null && d.longitude != null)
    .map((d) => ({
      id: d.id,
      title: d.name,
      subtitle: d.region,
      latitude: d.latitude!,
      longitude: d.longitude!,
    }));
  const activeFilters =
    (filters.region ? 1 : 0) + (filters.minRating ? 1 : 0) + (filters.sort !== 'rating' ? 1 : 0);

  function askLocation() {
    Alert.alert(
      'Use your location?',
      'Nu Engobgn uses your location only to sort places by distance. It is not stored and the app works without it.',
      [
        { text: 'Not now', style: 'cancel' },
        {
          text: 'Continue',
          onPress: async () => {
            try {
              const { status } = await Location.requestForegroundPermissionsAsync();
              if (status !== 'granted')
                return Alert.alert(
                  'Location is off',
                  'You can keep browsing. To sort by distance, allow location in your phone settings.',
                );
              const pos = await Location.getCurrentPositionAsync({
                accuracy: Location.Accuracy.Balanced,
              });
              setLoc({ lat: pos.coords.latitude, lng: pos.coords.longitude });
              setFilters((f) => ({ ...f, sort: 'distance' }));
            } catch {
              Alert.alert(
                'Could not find your location',
                'GPS may be off or weak. Try again outdoors, or keep browsing without it.',
              );
            }
          },
        },
      ],
    );
  }

  const active = view === 'list' ? list : map;
  return (
    <SafeAreaView
      edges={['left', 'right']}
      style={{ flex: 1, backgroundColor: t.colors.background }}
    >
      <OfflineBanner />
      <View
        style={{
          paddingHorizontal: t.screenPadding,
          paddingTop: t.spacing.sm,
          paddingBottom: t.spacing.md,
          gap: t.spacing.md,
          backgroundColor: t.colors.background,
          borderBottomWidth: 1,
          borderBottomColor: t.colors.border,
        }}
      >
        <View style={{ flexDirection: 'row', gap: t.spacing.sm, alignItems: 'center' }}>
          <View
            style={[
              {
                flex: 1,
                minHeight: 50,
                flexDirection: 'row',
                alignItems: 'center',
                gap: t.spacing.sm,
                paddingHorizontal: t.spacing.md + 2,
                borderRadius: t.radius.full,
                borderWidth: 1,
                borderColor: t.colors.border,
                backgroundColor: t.colors.surface,
              },
              t.mode === 'light' ? t.elevation.subtle : null,
            ]}
          >
            <Icon name="search" size={20} color="primary" />
            <TextInput
              ref={inputRef}
              accessibilityLabel="Search destinations"
              value={text}
              onChangeText={setText}
              placeholder="Search places, regions, attractions"
              placeholderTextColor={t.colors.textMuted}
              returnKeyType="search"
              style={[t.typography.body, { flex: 1, color: t.colors.text, minHeight: 44 }]}
            />
            {text ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Clear search"
                onPress={() => setText('')}
                style={{ width: 36, height: 44, alignItems: 'center', justifyContent: 'center' }}
              >
                <Icon name="close-circle" size={20} color="textMuted" />
              </Pressable>
            ) : null}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={activeFilters ? `Filters, ${activeFilters} active` : 'Filters'}
            onPress={() => setSheet(true)}
            style={[
              {
                width: 50,
                height: 50,
                borderRadius: 25,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: activeFilters ? t.colors.primary : t.colors.surface,
                borderWidth: 1,
                borderColor: activeFilters ? t.colors.primary : t.colors.border,
              },
              t.mode === 'light' ? t.elevation.subtle : null,
            ]}
          >
            <Icon name="options" size={21} color={activeFilters ? 'textOnPrimary' : 'primary'} />
            {activeFilters > 0 ? (
              <View
                style={{
                  position: 'absolute',
                  top: -2,
                  right: -2,
                  minWidth: 20,
                  height: 20,
                  borderRadius: 10,
                  backgroundColor: t.colors.accent,
                  borderWidth: 2,
                  borderColor: t.colors.background,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text
                  variant="caption"
                  style={{ color: t.colors.textOnPrimary, fontSize: 10, lineHeight: 13 }}
                >
                  {activeFilters}
                </Text>
              </View>
            ) : null}
          </Pressable>
        </View>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={[
            { id: 'all', name: 'All', slug: undefined as string | undefined },
            ...(categories.data ?? []),
          ]}
          keyExtractor={(c) => c.id}
          contentContainerStyle={{ gap: t.spacing.sm }}
          renderItem={({ item }) => (
            <Chip
              label={item.name}
              selected={category === item.slug}
              onPress={() => setCategory(item.slug)}
            />
          )}
        />
        <Segmented
          value={view}
          onChange={setView}
          options={[
            { value: 'list', label: 'List' },
            { value: 'map', label: 'Map' },
          ]}
        />
      </View>

      {view === 'list' ? (
        <FlatList
          data={items}
          keyExtractor={(d) => d.id}
          contentContainerStyle={{
            padding: t.screenPadding,
            paddingBottom: 116,
            gap: t.spacing.md,
            flexGrow: 1,
          }}
          refreshControl={
            <RefreshControl
              refreshing={list.isRefetching && !list.isFetchingNextPage}
              onRefresh={() => void list.refetch()}
              tintColor={t.colors.primary}
            />
          }
          onEndReachedThreshold={0.6}
          onEndReached={() =>
            list.hasNextPage && !list.isFetchingNextPage && void list.fetchNextPage()
          }
          ListHeaderComponent={
            items.length > 0 ? (
              <Text variant="caption" color="textMuted">
                Showing {items.length} {items.length === 1 ? 'destination' : 'destinations'}
              </Text>
            ) : undefined
          }
          ListEmptyComponent={
            <QueryBoundary
              query={list}
              isEmpty
              emptyTitle="No places found"
              emptyBody="Try a different spelling, or clear a filter."
              emptyAction={{
                label: 'Clear filters',
                onPress: () => {
                  setText('');
                  setCategory(undefined);
                  setFilters(DEFAULT_FILTERS);
                },
              }}
            >
              <View />
            </QueryBoundary>
          }
          ListFooterComponent={list.isFetchingNextPage ? <StateView kind="loading" /> : undefined}
          renderItem={({ item }) => <DestinationCard d={item} />}
        />
      ) : (
        <View style={{ flex: 1 }}>
          {mapPoints.length === 0 ? (
            <QueryBoundary query={map} isEmpty emptyTitle="No places on the map">
              <View />
            </QueryBoundary>
          ) : (
            <DestinationMap
              points={mapPoints}
              style={{ flex: 1, borderRadius: 0 }}
              onPressPoint={(id) => router.push({ pathname: '/destination/[id]', params: { id } })}
            />
          )}
          {active.isError && !map.data ? (
            <QueryBoundary query={map}>
              <View />
            </QueryBoundary>
          ) : null}
          <View
            style={[
              {
                position: 'absolute',
                bottom: 96,
                alignSelf: 'center',
                backgroundColor: t.colors.scrimLight,
                paddingHorizontal: t.spacing.lg,
                paddingVertical: t.spacing.sm,
                borderRadius: t.radius.full,
                borderWidth: 1,
                borderColor: t.colors.border,
              },
              t.mode === 'light' ? t.elevation.card : null,
            ]}
          >
            <Text variant="caption" color="text">
              Tap a pin, then its label, to open the place.
            </Text>
          </View>
        </View>
      )}
      <FilterSheet
        visible={sheet}
        value={filters}
        hasLocation={!!loc}
        onApply={(f) => {
          setFilters(f);
          setSheet(false);
        }}
        onClose={() => setSheet(false)}
        onRequestLocation={askLocation}
      />
    </SafeAreaView>
  );
}
