import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import React from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { Banner, Chip, DestinationCard, Icon, QueryBoundary, Screen, SectionHeader, Text } from '../../src/components';
import { flatten, useCategories, useDestinations } from '../../src/features/destinations';
import { useAuth } from '../../src/state/AuthProvider';
import { useTheme, type ColorTokens } from '../../src/theme';

export default function Home() {
  const t = useTheme();
  const router = useRouter();
  const qc = useQueryClient();
  const { user, status } = useAuth();
  const categories = useCategories();
  const featured = useDestinations({ sort: 'rating', limit: 6 });
  const recent = useDestinations({ sort: 'newest', limit: 4 });
  const refreshing = featured.isRefetching || recent.isRefetching;

  const services: {
    type: 'HOTEL' | 'TOUR_GUIDE' | 'TOUR_PACKAGE';
    label: string;
    caption: string;
    icon: 'bed-outline' | 'person-outline' | 'compass-outline';
    tintBg: string;
    iconColor: keyof ColorTokens;
  }[] = [
    { type: 'HOTEL', label: 'Hotels', caption: 'Curated stays', icon: 'bed-outline', tintBg: t.colors.primarySoft, iconColor: 'primary' },
    { type: 'TOUR_GUIDE', label: 'Guides', caption: 'Local experts', icon: 'person-outline', tintBg: t.colors.accentSoft, iconColor: 'accentText' },
    {
      type: 'TOUR_PACKAGE',
      label: 'Tours',
      caption: 'Full trips',
      icon: 'compass-outline',
      tintBg: t.colors.highlightSoft,
      iconColor: t.mode === 'dark' ? 'highlight' : 'highlightText',
    },
  ];

  return (
    <Screen onRefresh={() => void qc.invalidateQueries()} refreshing={refreshing}>
      {/* Editorial Hero Banner */}
      <View
        style={[
          {
            backgroundColor: t.colors.heroBg,
            borderRadius: t.radius.xl,
            padding: t.spacing.xl,
            gap: t.spacing.lg,
          },
          t.mode === 'light' ? t.elevation.floating : null,
        ]}
      >
        <View style={{ gap: t.spacing.sm }}>
          <View
            style={{
              alignSelf: 'flex-start',
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              backgroundColor: t.colors.heroSurface,
              paddingHorizontal: t.spacing.md,
              paddingVertical: 5,
              borderRadius: t.radius.full,
            }}
          >
            <Icon name="earth" size={14} color="highlight" />
            <Text variant="overline" style={{ color: t.colors.heroText }}>
              Ethiopia Travel Guide
            </Text>
          </View>
          <Text variant="display" accessibilityRole="header" style={{ color: t.colors.heroText }}>
            {status === 'authed' && user ? `Hello, ${user.name.split(' ')[0]}` : 'Discover Ethiopia'}
          </Text>
          <Text style={{ color: t.colors.heroTextMuted }}>
            Explore ancient heritage, highland landscapes, and trusted local experiences.
          </Text>
        </View>

        <Pressable
          accessibilityRole="search"
          accessibilityLabel="Search destinations"
          onPress={() => router.push({ pathname: '/(tabs)/explore', params: { focus: '1' } })}
          style={({ pressed }) => [
            {
              minHeight: 54,
              flexDirection: 'row',
              alignItems: 'center',
              gap: t.spacing.md,
              paddingLeft: t.spacing.lg,
              paddingRight: t.spacing.sm,
              borderRadius: t.radius.full,
              backgroundColor: pressed ? t.colors.surfaceRaised : t.colors.surface,
            },
            t.mode === 'light' ? t.elevation.card : null,
          ]}
        >
          <Icon name="search" size={20} color="primary" />
          <Text color="textMuted" style={{ flex: 1 }}>Search places, regions, attractions</Text>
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
            <Icon name="options-outline" size={18} color="primary" />
          </View>
        </Pressable>
      </View>

      {status === 'authed' && user && !user.emailVerified ? (
        <Banner kind="warning" title="Verify your email" message="You need a verified email to write reviews and send booking requests." actionLabel="Verify now" onAction={() => router.push('/(auth)/verify-email')} />
      ) : null}

      {/* Categories */}
      {(categories.data ?? []).length > 0 ? (
        <View style={{ gap: t.spacing.sm }}>
          <Text variant="overline" color="textMuted">Browse by interest</Text>
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={categories.data ?? []}
            keyExtractor={(c) => c.id}
            contentContainerStyle={{ gap: t.spacing.sm, paddingVertical: 2 }}
            renderItem={({ item }) => (
              <Chip label={item.name} onPress={() => router.push({ pathname: '/(tabs)/explore', params: { category: item.slug } })} />
            )}
          />
        </View>
      ) : null}

      {/* Featured Destinations */}
      <View style={{ gap: t.spacing.md }}>
        <SectionHeader
          title="Featured destinations"
          subtitle="Top-rated wonders across Ethiopia"
          actionLabel="See all"
          onAction={() => router.push('/(tabs)/explore')}
        />
        <QueryBoundary query={featured} isEmpty={flatten(featured.data).length === 0} emptyTitle="No destinations yet" emptyBody="Check back soon.">
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={flatten(featured.data)}
            keyExtractor={(d) => d.id}
            contentContainerStyle={{ gap: t.spacing.md, paddingBottom: 4 }}
            renderItem={({ item }) => <DestinationCard d={item} variant="large" width={284} />}
          />
        </QueryBoundary>
      </View>

      {/* Services Trio */}
      <View style={{ gap: t.spacing.md }}>
        <SectionHeader
          title="Hotels, guides and tours"
          subtitle="Verified local travel partners"
          actionLabel="See all"
          onAction={() => router.push('/services')}
        />
        <View style={{ flexDirection: 'row', gap: t.spacing.md }}>
          {services.map((s) => (
            <Pressable
              key={s.type}
              accessibilityRole="button"
              accessibilityLabel={s.label}
              onPress={() => router.push({ pathname: '/services', params: { type: s.type } })}
              style={({ pressed }) => [
                {
                  flex: 1,
                  minHeight: 112,
                  padding: t.spacing.md,
                  borderRadius: t.radius.md,
                  backgroundColor: pressed ? t.colors.surfaceRaised : t.colors.surface,
                  borderWidth: 1,
                  borderColor: t.colors.border,
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  transform: [{ scale: pressed ? 0.98 : 1 }],
                },
                t.mode === 'light' ? t.elevation.card : null,
              ]}
            >
              <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: s.tintBg, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={s.icon} size={22} color={s.iconColor} />
              </View>
              <Text variant="label">{s.label}</Text>
              <Text variant="caption" color="textMuted" style={{ fontSize: 11, lineHeight: 14 }}>{s.caption}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Recently Added */}
      <View style={{ gap: t.spacing.md }}>
        <SectionHeader title="Recently added" subtitle="Fresh places to inspire your itinerary" />
        <QueryBoundary query={recent} isEmpty={flatten(recent.data).length === 0}>
          <View style={{ gap: t.spacing.md }}>{flatten(recent.data).map((d) => <DestinationCard key={d.id} d={d} />)}</View>
        </QueryBoundary>
      </View>
    </Screen>
  );
}
