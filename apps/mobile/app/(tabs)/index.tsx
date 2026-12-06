import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import React from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { Banner, Chip, DestinationCard, Icon, QueryBoundary, Screen, SectionHeader, Text } from '../../src/components';
import { flatten, useCategories, useDestinations } from '../../src/features/destinations';
import { useAuth } from '../../src/state/AuthProvider';
import { useTheme } from '../../src/theme';

export default function Home() {
  const t = useTheme();
  const router = useRouter();
  const qc = useQueryClient();
  const { user, status } = useAuth();
  const categories = useCategories();
  const featured = useDestinations({ sort: 'rating', limit: 6 });
  const recent = useDestinations({ sort: 'newest', limit: 4 });
  const refreshing = featured.isRefetching || recent.isRefetching;

  const services = [
    { type: 'HOTEL', label: 'Hotels', icon: 'bed-outline' },
    { type: 'TOUR_GUIDE', label: 'Guides', icon: 'person-outline' },
    { type: 'TOUR_PACKAGE', label: 'Tours', icon: 'bus-outline' },
  ] as const;

  return (
    <Screen onRefresh={() => void qc.invalidateQueries()} refreshing={refreshing}>
      <View style={{ gap: 2 }}>
        <Text variant="title" accessibilityRole="header">{status === 'authed' && user ? `Hello, ${user.name.split(' ')[0]}` : 'Discover Ethiopia'}</Text>
        <Text color="textMuted">Find places to visit, plan your trip and ask for bookings.</Text>
      </View>

      {status === 'authed' && user && !user.emailVerified ? (
        <Banner kind="warning" title="Verify your email" message="You need a verified email to write reviews and send booking requests." actionLabel="Verify now" onAction={() => router.push('/(auth)/verify-email')} />
      ) : null}

      <Pressable accessibilityRole="search" accessibilityLabel="Search destinations" onPress={() => router.push({ pathname: '/(tabs)/explore', params: { focus: '1' } })}
        style={{ minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: t.spacing.md, paddingHorizontal: t.spacing.lg, borderRadius: t.radius.full, backgroundColor: t.colors.surface, borderWidth: 1, borderColor: t.colors.border }}>
        <Icon name="search" size={20} color="textMuted" />
        <Text color="textMuted">Search places, regions, attractions</Text>
      </Pressable>

      <FlatList horizontal showsHorizontalScrollIndicator={false} data={categories.data ?? []} keyExtractor={(c) => c.id} contentContainerStyle={{ gap: t.spacing.sm }}
        renderItem={({ item }) => <Chip label={item.name} onPress={() => router.push({ pathname: '/(tabs)/explore', params: { category: item.slug } })} />} />

      <SectionHeader title="Featured destinations" actionLabel="See all" onAction={() => router.push('/(tabs)/explore')} />
      <QueryBoundary query={featured} isEmpty={flatten(featured.data).length === 0} emptyTitle="No destinations yet" emptyBody="Check back soon.">
        <FlatList horizontal showsHorizontalScrollIndicator={false} data={flatten(featured.data)} keyExtractor={(d) => d.id} contentContainerStyle={{ gap: t.spacing.md }} renderItem={({ item }) => <DestinationCard d={item} variant="large" width={270} />} />
      </QueryBoundary>

      <SectionHeader title="Hotels, guides and tours" actionLabel="See all" onAction={() => router.push('/services')} />
      <View style={{ flexDirection: 'row', gap: t.spacing.md }}>
        {services.map((s) => (
          <Pressable key={s.type} accessibilityRole="button" accessibilityLabel={s.label} onPress={() => router.push({ pathname: '/services', params: { type: s.type } })}
            style={{ flex: 1, minHeight: 88, borderRadius: t.radius.md, backgroundColor: t.colors.surface, borderWidth: 1, borderColor: t.colors.border, alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            <Icon name={s.icon} size={26} color="primary" />
            <Text variant="label">{s.label}</Text>
          </Pressable>
        ))}
      </View>

      <SectionHeader title="Recently added" />
      <QueryBoundary query={recent} isEmpty={flatten(recent.data).length === 0}>
        <View style={{ gap: t.spacing.md }}>{flatten(recent.data).map((d) => <DestinationCard key={d.id} d={d} />)}</View>
      </QueryBoundary>
    </Screen>
  );
}
