import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, View } from 'react-native';
import { formatDistance } from '../lib/format';
import { useTheme } from '../theme';
import type { DestinationSummary } from '../types/api';
import { Card } from './Card';
import { FavoriteButton } from './FavoriteButton';
import { Icon } from './Icon';
import { PhotoScrim } from './MintBackdrop';
import { RatingStars } from './RatingStars';
import { RemoteImage } from './RemoteImage';
import { Text } from './Text';

export function DestinationCard({
  d,
  variant = 'row',
  width,
}: {
  d: DestinationSummary;
  variant?: 'row' | 'large' | 'grid';
  width?: number;
}) {
  const t = useTheme();
  const router = useRouter();
  const open = () => router.push({ pathname: '/destination/[id]', params: { id: d.id } });
  const locationText = [d.city, d.region].filter(Boolean).join(', ');
  const meta = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <Icon name="location-outline" size={14} color="primary" />
      <Text variant="caption" color="textMuted" numberOfLines={1} style={{ flexShrink: 1 }}>
        {locationText}
        {d.distanceKm != null ? `  ·  ${formatDistance(d.distanceKm)}` : ''}
      </Text>
    </View>
  );

  if (variant === 'large') {
    return (
      <Pressable
        onPress={open}
        accessibilityRole="button"
        accessibilityLabel={`${d.name}, ${d.region}`}
        style={({ pressed }) => [
          {
            width: width ?? 296,
            height: 326,
            borderRadius: t.radius.xl,
            overflow: 'hidden',
            backgroundColor: t.colors.heroBg,
            transform: [{ scale: pressed ? 0.985 : 1 }],
          },
          t.mode === 'light' ? t.elevation.floating : null,
        ]}
      >
        <RemoteImage uri={d.coverImageUrl} alt={d.name} style={{ width: '100%', height: '100%' }} />
        <PhotoScrim height={170} intensity={0.62} />

        {/* Top frosted rating badge (left) & floating heart (right) */}
        <View
          style={{
            position: 'absolute',
            top: t.spacing.md + 2,
            left: t.spacing.md + 2,
            right: t.spacing.md + 2,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 5,
              paddingHorizontal: 12,
              paddingVertical: 7,
              borderRadius: t.radius.full,
              backgroundColor: t.colors.glassDark,
              borderWidth: 1,
              borderColor: t.colors.glassDarkBorder,
            }}
          >
            <Icon name="star" size={14} color="highlight" />
            <Text variant="label" style={{ color: t.colors.onMedia, fontSize: 13, lineHeight: 16 }}>
              {d.avgRating > 0 ? d.avgRating.toFixed(1) : 'New'}
            </Text>
          </View>
          <FavoriteButton id={d.id} isFavorite={d.isFavorite} overlay />
        </View>

        {/* Bottom frosted dark-glass overlay card matching the reference design */}
        <View
          style={{
            position: 'absolute',
            left: t.spacing.md,
            right: t.spacing.md,
            bottom: t.spacing.md,
            borderRadius: t.radius.lg - 2,
            backgroundColor: t.colors.glassDark,
            borderWidth: 1,
            borderColor: t.colors.glassDarkBorder,
            paddingHorizontal: t.spacing.md + 2,
            paddingVertical: t.spacing.md,
            flexDirection: 'row',
            alignItems: 'flex-end',
            gap: t.spacing.sm,
          }}
        >
          <View style={{ flex: 1, gap: 3 }}>
            <Text
              variant="subheading"
              numberOfLines={1}
              style={{ color: t.colors.onMedia, fontSize: 17, lineHeight: 22 }}
            >
              {d.name}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Icon name="location-outline" size={13} color="heroTextMuted" />
              <Text
                variant="caption"
                numberOfLines={1}
                style={{ color: t.colors.heroTextMuted, flexShrink: 1 }}
              >
                {locationText || d.region}
              </Text>
            </View>
            <Text
              variant="caption"
              numberOfLines={1}
              style={{ color: t.colors.onMedia, opacity: 0.9, marginTop: 2 }}
            >
              {d.reviewCount > 0
                ? `${d.reviewCount} ${d.reviewCount === 1 ? 'explorer review' : 'explorer reviews'}`
                : (d.categories[0] ?? 'Ethiopia highlight')}
            </Text>
          </View>

          <View
            style={{
              backgroundColor: t.colors.primary,
              paddingHorizontal: 14,
              paddingVertical: 9,
              borderRadius: t.radius.full,
            }}
          >
            <Text
              variant="label"
              style={{ color: t.colors.textOnPrimary, fontSize: 12, lineHeight: 16 }}
            >
              Explore
            </Text>
          </View>
        </View>
      </Pressable>
    );
  }

  if (variant === 'grid') {
    return (
      <Pressable
        onPress={open}
        accessibilityRole="button"
        accessibilityLabel={`${d.name}, ${d.region}`}
        style={({ pressed }) => [
          {
            flex: 1,
            height: 176,
            borderRadius: t.radius.lg,
            overflow: 'hidden',
            backgroundColor: t.colors.heroBg,
            transform: [{ scale: pressed ? 0.98 : 1 }],
          },
          t.mode === 'light' ? t.elevation.card : null,
        ]}
      >
        <RemoteImage uri={d.coverImageUrl} alt={d.name} style={{ width: '100%', height: '100%' }} />
        <PhotoScrim height={96} intensity={0.76} />
        <View
          style={{
            position: 'absolute',
            top: 10,
            left: 10,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 3,
            paddingHorizontal: 8,
            paddingVertical: 4,
            borderRadius: t.radius.full,
            backgroundColor: t.colors.glassDark,
            borderWidth: 1,
            borderColor: t.colors.glassDarkBorder,
          }}
        >
          <Icon name="star" size={11} color="highlight" />
          <Text variant="label" style={{ color: t.colors.onMedia, fontSize: 11, lineHeight: 14 }}>
            {d.avgRating > 0 ? d.avgRating.toFixed(1) : 'New'}
          </Text>
        </View>
        <View style={{ position: 'absolute', bottom: 10, left: 10, right: 10, gap: 2 }}>
          <Text
            variant="label"
            numberOfLines={1}
            style={{ color: t.colors.onMedia, fontSize: 14, lineHeight: 18 }}
          >
            {d.name}
          </Text>
          <Text
            variant="caption"
            numberOfLines={1}
            style={{ color: t.colors.heroTextMuted, fontSize: 11, lineHeight: 14 }}
          >
            {d.region}
          </Text>
        </View>
      </Pressable>
    );
  }

  return (
    <Card
      onPress={open}
      accessibilityLabel={`${d.name}, ${d.region}`}
      style={{
        padding: t.spacing.sm + 2,
        flexDirection: 'row',
        gap: t.spacing.md,
        alignItems: 'center',
      }}
    >
      <View style={{ position: 'relative' }}>
        <RemoteImage
          uri={d.coverImageUrl}
          alt={d.name}
          style={{ width: 96, height: 96, borderRadius: t.radius.md }}
        />
        {d.avgRating > 0 ? (
          <View
            style={{
              position: 'absolute',
              bottom: 6,
              left: 6,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 3,
              paddingHorizontal: 8,
              paddingVertical: 3,
              borderRadius: t.radius.full,
              backgroundColor: t.colors.glassDark,
              borderWidth: 1,
              borderColor: t.colors.glassDarkBorder,
            }}
          >
            <Icon name="star" size={11} color="highlight" />
            <Text variant="label" style={{ color: t.colors.onMedia, fontSize: 11, lineHeight: 14 }}>
              {d.avgRating.toFixed(1)}
            </Text>
          </View>
        ) : null}
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <Text variant="subheading" numberOfLines={2}>
          {d.name}
        </Text>
        {meta}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <RatingStars value={d.avgRating} showValue size={13} />
          {d.reviewCount > 0 ? (
            <Text variant="caption" color="textMuted">
              ({d.reviewCount})
            </Text>
          ) : null}
        </View>
      </View>
      <FavoriteButton id={d.id} isFavorite={d.isFavorite} />
    </Card>
  );
}
