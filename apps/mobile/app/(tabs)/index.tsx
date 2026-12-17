import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  FlatList,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import {
  Banner,
  Chip,
  DestinationCard,
  HeaderBell,
  Icon,
  QueryBoundary,
  RemoteImage,
  Screen,
  SectionHeader,
  Text,
  type IconName,
} from '../../src/components';
import { flatten, useCategories, useDestinations } from '../../src/features/destinations';
import { useAuth } from '../../src/state/AuthProvider';
import { useTheme, useThemePreference, type ColorTokens } from '../../src/theme';

function categoryIcon(slug: string): IconName {
  const s = slug.toLowerCase();
  if (s.includes('nature') || s.includes('mountain') || s.includes('park') || s.includes('trek'))
    return 'leaf-outline';
  if (s.includes('water') || s.includes('lake') || s.includes('beach') || s.includes('fall'))
    return 'water-outline';
  if (
    s.includes('histor') ||
    s.includes('heritage') ||
    s.includes('church') ||
    s.includes('castle')
  )
    return 'business-outline';
  if (s.includes('cultur') || s.includes('food') || s.includes('coffee')) return 'cafe-outline';
  if (s.includes('wild') || s.includes('safari')) return 'paw-outline';
  return 'compass-outline';
}

function MovingTripHeadline() {
  const t = useTheme();
  const translateX = useRef(new Animated.Value(0)).current;
  const [itemWidth, setItemWidth] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (active) setReduceMotion(enabled);
      })
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => {
      active = false;
      sub.remove();
    };
  }, []);

  useEffect(() => {
    if (reduceMotion || itemWidth <= 0) {
      translateX.setValue(0);
      return;
    }
    translateX.setValue(0);
    const anim = Animated.loop(
      Animated.timing(translateX, {
        toValue: -itemWidth,
        duration: Math.max(6000, Math.round(itemWidth * 24)),
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    anim.start();
    return () => anim.stop();
  }, [itemWidth, reduceMotion, translateX]);

  const item = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingRight: 36 }}>
      <Text
        variant="display"
        numberOfLines={1}
        style={{ fontSize: 27, lineHeight: 34, letterSpacing: -0.5 }}
      >
        Let&apos;s Prepare Your Trip
      </Text>
      <View
        style={{
          width: 34,
          height: 34,
          borderRadius: 17,
          backgroundColor: t.colors.primarySoft,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon name="airplane" size={18} color="primary" />
      </View>
    </View>
  );

  if (reduceMotion) {
    return (
      <View accessibilityRole="header" accessibilityLabel="Let's Prepare Your Trip">
        {item}
      </View>
    );
  }

  return (
    <View
      accessibilityRole="header"
      accessibilityLabel="Let's Prepare Your Trip"
      style={{ overflow: 'hidden', width: '100%' }}
    >
      <ScrollView
        horizontal
        scrollEnabled={false}
        showsHorizontalScrollIndicator={false}
        pointerEvents="none"
      >
        <Animated.View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            transform: [{ translateX }],
          }}
        >
          <View
            onLayout={(e) => {
              const w = Math.ceil(e.nativeEvent.layout.width);
              if (w > 0 && w !== itemWidth) setItemWidth(w);
            }}
          >
            {item}
          </View>
          <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {item}
          </View>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

export default function Home() {
  const t = useTheme();
  const { toggleMode } = useThemePreference();
  const router = useRouter();
  const qc = useQueryClient();
  const { user, status } = useAuth();
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const categories = useCategories();
  const featured = useDestinations({ sort: 'rating', limit: 6 });
  const nearby = useDestinations({
    sort: 'newest',
    category: activeCategory ?? undefined,
    limit: 6,
  });
  const refreshing = featured.isRefetching || nearby.isRefetching;

  const firstName = status === 'authed' && user ? user.name.trim().split(/\s+/)[0] : null;
  const initials =
    status === 'authed' && user
      ? user.name
          .trim()
          .split(/\s+/)
          .map((p) => p[0])
          .join('')
          .slice(0, 2)
          .toUpperCase()
      : 'NE';

  const nearbyItems = flatten(nearby.data);
  const nearbyPairs = useMemo(() => {
    const rows: (typeof nearbyItems)[] = [];
    for (let i = 0; i < Math.min(nearbyItems.length, 4); i += 2) {
      rows.push(nearbyItems.slice(i, i + 2));
    }
    return rows;
  }, [nearbyItems]);

  const services: {
    type: 'HOTEL' | 'TOUR_GUIDE' | 'TOUR_PACKAGE';
    label: string;
    caption: string;
    icon: 'bed-outline' | 'person-outline' | 'compass-outline';
    tintBg: string;
    iconColor: keyof ColorTokens;
  }[] = [
    {
      type: 'HOTEL',
      label: 'Hotels',
      caption: 'Curated stays',
      icon: 'bed-outline',
      tintBg: t.colors.primarySoft,
      iconColor: 'primary',
    },
    {
      type: 'TOUR_GUIDE',
      label: 'Guides',
      caption: 'Local experts',
      icon: 'person-outline',
      tintBg: t.colors.accentSoft,
      iconColor: 'accentText',
    },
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
    <Screen
      mintWash
      tabBarSpace
      edges={['top', 'left', 'right']}
      onRefresh={() => void qc.invalidateQueries()}
      refreshing={refreshing}
      contentStyle={{ gap: t.spacing.xl - 4 }}
      header={
        <View
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open profile"
            onPress={() => router.push('/(tabs)/profile')}
            style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.md, flex: 1 }}
          >
            {status === 'authed' && user?.imageUrl ? (
              <RemoteImage
                uri={user.imageUrl}
                alt={user.name}
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: 23,
                  borderWidth: 2,
                  borderColor: t.colors.surface,
                }}
              />
            ) : (
              <View
                style={[
                  {
                    width: 46,
                    height: 46,
                    borderRadius: 23,
                    backgroundColor: t.colors.primary,
                    borderWidth: 2,
                    borderColor: t.colors.surface,
                    alignItems: 'center',
                    justifyContent: 'center',
                  },
                  t.mode === 'light' ? t.elevation.subtle : null,
                ]}
              >
                <Text variant="label" style={{ color: t.colors.textOnPrimary, fontSize: 15 }}>
                  {initials}
                </Text>
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Text variant="subheading" numberOfLines={1} style={{ fontSize: 16, lineHeight: 21 }}>
                {firstName ? `Hello ${firstName}!` : 'Hello Explorer!'}
              </Text>
              <Text variant="caption" color="textMuted" numberOfLines={1}>
                {status === 'authed' ? 'Ethiopia Traveler' : 'Nu Engobgn Guide'}
              </Text>
            </View>
          </Pressable>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                t.mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
              }
              onPress={toggleMode}
              style={({ pressed }) => [
                {
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  backgroundColor: pressed ? t.colors.surfaceRaised : t.colors.surface,
                  borderWidth: 1,
                  borderColor: t.colors.border,
                  alignItems: 'center',
                  justifyContent: 'center',
                },
                t.mode === 'light' ? t.elevation.subtle : null,
              ]}
            >
              <Icon
                name={t.mode === 'dark' ? 'sunny-outline' : 'moon-outline'}
                size={20}
                color="text"
              />
            </Pressable>
            <HeaderBell />
          </View>
        </View>
      }
    >
      {/* Hero Headline + Pill Search Bar + Filter Button */}
      <View style={{ gap: t.spacing.md + 2 }}>
        <MovingTripHeadline />

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm + 2 }}>
          <Pressable
            accessibilityRole="search"
            accessibilityLabel="Search destinations"
            onPress={() => router.push({ pathname: '/(tabs)/explore', params: { focus: '1' } })}
            style={({ pressed }) => [
              {
                flex: 1,
                minHeight: 54,
                flexDirection: 'row',
                alignItems: 'center',
                gap: t.spacing.md,
                paddingHorizontal: t.spacing.lg,
                borderRadius: t.radius.full,
                backgroundColor: pressed ? t.colors.surfaceRaised : t.colors.surface,
                borderWidth: 1,
                borderColor: t.colors.border,
              },
              t.mode === 'light' ? t.elevation.subtle : null,
            ]}
          >
            <Icon name="search-outline" size={21} color="textMuted" />
            <Text color="textMuted" style={{ flex: 1 }}>
              Search your place
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open filters"
            onPress={() => router.push('/(tabs)/explore')}
            style={({ pressed }) => [
              {
                width: 54,
                height: 54,
                borderRadius: 27,
                backgroundColor: pressed ? t.colors.primarySoft : t.colors.surface,
                borderWidth: 1,
                borderColor: t.colors.border,
                alignItems: 'center',
                justifyContent: 'center',
                transform: [{ scale: pressed ? 0.95 : 1 }],
              },
              t.mode === 'light' ? t.elevation.subtle : null,
            ]}
          >
            <Icon name="options-outline" size={21} color="text" />
          </Pressable>
        </View>
      </View>

      {status === 'authed' && user && !user.emailVerified ? (
        <Banner
          kind="warning"
          title="Verify your email"
          message="You need a verified email to write reviews and send booking requests."
          actionLabel="Verify now"
          onAction={() => router.push('/(auth)/verify-email')}
        />
      ) : null}

      {/* Recommended Immersive Cards */}
      <View style={{ gap: t.spacing.md }}>
        <SectionHeader
          title="Recommended"
          actionLabel="See all"
          onAction={() => router.push('/(tabs)/explore')}
        />
        <QueryBoundary
          query={featured}
          isEmpty={flatten(featured.data).length === 0}
          emptyTitle="No destinations yet"
          emptyBody="Check back soon."
        >
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={flatten(featured.data)}
            keyExtractor={(d) => d.id}
            contentContainerStyle={{ gap: t.spacing.md, paddingBottom: 6 }}
            renderItem={({ item }) => <DestinationCard d={item} variant="large" width={296} />}
          />
        </QueryBoundary>
      </View>

      {/* Explore Nearby + Category Pills + 2-Column Photo Grid */}
      <View style={{ gap: t.spacing.md }}>
        <SectionHeader
          title="Explore Nearby"
          actionLabel="See all"
          onAction={() => router.push('/(tabs)/explore')}
        />

        {(categories.data ?? []).length > 0 ? (
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={[{ id: 'for-you', name: 'For You', slug: '' }, ...(categories.data ?? [])]}
            keyExtractor={(c) => c.id}
            contentContainerStyle={{ gap: t.spacing.sm, paddingVertical: 2 }}
            renderItem={({ item }) => {
              const isAll = item.slug === '';
              const selected = isAll ? activeCategory === null : activeCategory === item.slug;
              return (
                <Chip
                  label={item.name}
                  selected={selected}
                  icon={isAll ? undefined : categoryIcon(item.slug)}
                  onPress={() => setActiveCategory(isAll ? null : item.slug)}
                />
              );
            }}
          />
        ) : null}

        <QueryBoundary
          query={nearby}
          isEmpty={nearbyItems.length === 0}
          emptyTitle="No places in this category"
          emptyBody="Try another category or explore all destinations."
        >
          <View style={{ gap: t.spacing.md }}>
            {nearbyPairs.map((pair, idx) => (
              <View key={idx} style={{ flexDirection: 'row', gap: t.spacing.md }}>
                {pair.map((d) => (
                  <DestinationCard key={d.id} d={d} variant="grid" />
                ))}
                {pair.length === 1 ? <View style={{ flex: 1 }} /> : null}
              </View>
            ))}
          </View>
        </QueryBoundary>
      </View>

      {/* Verified Local Travel Partners */}
      <View style={{ gap: t.spacing.md }}>
        <SectionHeader
          title="Stays, guides & tours"
          subtitle="Verified Ethiopian travel partners"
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
                  borderRadius: t.radius.lg,
                  backgroundColor: pressed ? t.colors.surfaceRaised : t.colors.surface,
                  borderWidth: 1,
                  borderColor: t.colors.border,
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  transform: [{ scale: pressed ? 0.97 : 1 }],
                },
                t.mode === 'light' ? t.elevation.card : null,
              ]}
            >
              <View
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: 23,
                  backgroundColor: s.tintBg,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon name={s.icon} size={22} color={s.iconColor} />
              </View>
              <Text variant="label">{s.label}</Text>
              <Text variant="caption" color="textMuted" style={{ fontSize: 11, lineHeight: 14 }}>
                {s.caption}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
    </Screen>
  );
}
