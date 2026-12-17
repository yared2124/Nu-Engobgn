import { useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { FlatList, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Chip,
  OfflineBanner,
  QueryBoundary,
  ServiceCard,
  StateView,
  Text,
} from '../../src/components';
import { useRegions, flatten } from '../../src/features/destinations';
import { useServices } from '../../src/features/services';
import { first } from '../../src/lib/params';
import { useTheme } from '../../src/theme';

const TYPES = [
  { v: undefined, label: 'All' },
  { v: 'HOTEL', label: 'Hotels' },
  { v: 'TOUR_GUIDE', label: 'Guides' },
  { v: 'TOUR_PACKAGE', label: 'Tour packages' },
] as const;
const BANDS = [
  { v: undefined, label: 'Any price' },
  { v: 'low', label: 'Budget' },
  { v: 'mid', label: 'Mid-range' },
  { v: 'high', label: 'Premium' },
] as const;

export default function Services() {
  const t = useTheme();
  const p = useLocalSearchParams<{ type?: string; region?: string }>();
  const [type, setType] = useState<string | undefined>(first(p.type));
  const [region, setRegion] = useState<string | undefined>(first(p.region));
  const [band, setBand] = useState<'low' | 'mid' | 'high' | undefined>();
  const regions = useRegions();
  const q = useServices({ type, region, priceBand: band });
  const items = flatten(q.data);
  return (
    <SafeAreaView
      edges={['bottom', 'left', 'right']}
      style={{ flex: 1, backgroundColor: t.colors.background }}
    >
      <OfflineBanner />
      <View
        style={{
          paddingVertical: t.spacing.md,
          gap: t.spacing.sm,
          backgroundColor: t.colors.background,
          borderBottomWidth: 1,
          borderBottomColor: t.colors.border,
        }}
      >
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={TYPES as unknown as { v?: string; label: string }[]}
          keyExtractor={(x) => x.label}
          contentContainerStyle={{ paddingHorizontal: t.screenPadding, gap: t.spacing.sm }}
          renderItem={({ item }) => (
            <Chip label={item.label} selected={type === item.v} onPress={() => setType(item.v)} />
          )}
        />
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={[
            { v: undefined as string | undefined, label: 'All regions' },
            ...(regions.data ?? []).map((r) => ({ v: r as string | undefined, label: r })),
          ]}
          keyExtractor={(x) => x.label}
          contentContainerStyle={{ paddingHorizontal: t.screenPadding, gap: t.spacing.sm }}
          renderItem={({ item }) => (
            <Chip
              label={item.label}
              icon="location-outline"
              selected={region === item.v}
              onPress={() => setRegion(item.v)}
            />
          )}
        />
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={BANDS as unknown as { v?: 'low' | 'mid' | 'high'; label: string }[]}
          keyExtractor={(x) => x.label}
          contentContainerStyle={{ paddingHorizontal: t.screenPadding, gap: t.spacing.sm }}
          renderItem={({ item }) => (
            <Chip label={item.label} selected={band === item.v} onPress={() => setBand(item.v)} />
          )}
        />
      </View>
      <FlatList
        data={items}
        keyExtractor={(s) => s.id}
        contentContainerStyle={{ padding: t.screenPadding, gap: t.spacing.md, flexGrow: 1 }}
        onRefresh={() => void q.refetch()}
        refreshing={q.isRefetching && !q.isFetchingNextPage}
        onEndReached={() => q.hasNextPage && !q.isFetchingNextPage && void q.fetchNextPage()}
        ListHeaderComponent={
          items.length > 0 ? (
            <View style={{ gap: 2 }}>
              <Text variant="label" color="textMuted">
                {items.length} {items.length === 1 ? 'service' : 'services'} available
              </Text>
              <Text variant="caption" color="textMuted">
                Prices are indicative. Availability is confirmed by our team after you send a
                request.
              </Text>
            </View>
          ) : undefined
        }
        ListEmptyComponent={
          <QueryBoundary
            query={q}
            isEmpty
            emptyTitle="No services match"
            emptyBody="Try another region or price range."
            emptyAction={{
              label: 'Clear filters',
              onPress: () => {
                setType(undefined);
                setRegion(undefined);
                setBand(undefined);
              },
            }}
          >
            <View />
          </QueryBoundary>
        }
        ListFooterComponent={q.isFetchingNextPage ? <StateView kind="loading" /> : undefined}
        renderItem={({ item }) => <ServiceCard s={item} />}
      />
    </SafeAreaView>
  );
}
