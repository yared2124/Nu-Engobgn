import { useRouter } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import { formatDistance } from '../lib/format';
import { useTheme } from '../theme';
import type { DestinationSummary } from '../types/api';
import { Card } from './Card';
import { FavoriteButton } from './FavoriteButton';
import { Icon } from './Icon';
import { RatingStars } from './RatingStars';
import { RemoteImage } from './RemoteImage';
import { Text } from './Text';

export function DestinationCard({ d, variant = 'row', width }: { d: DestinationSummary; variant?: 'row' | 'large'; width?: number }) {
  const t = useTheme();
  const router = useRouter();
  const open = () => router.push({ pathname: '/destination/[id]', params: { id: d.id } });
  const locationText = [d.city, d.region].filter(Boolean).join(', ');
  const meta = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <Icon name="location-outline" size={14} color="primary" />
      <Text variant="caption" color="textMuted" numberOfLines={1} style={{ flexShrink: 1 }}>
        {locationText}{d.distanceKm != null ? `  ·  ${formatDistance(d.distanceKm)}` : ''}
      </Text>
    </View>
  );

  if (variant === 'large') {
    return (
      <Card onPress={open} accessibilityLabel={`${d.name}, ${d.region}`} style={{ width, padding: 0, overflow: 'hidden', borderRadius: t.radius.lg }}>
        <View style={{ position: 'relative' }}>
          <RemoteImage uri={d.coverImageUrl} alt={d.name} style={{ height: 184 }} />
          {/* Frosted rating badge top-left */}
          <View
            style={[
              {
                position: 'absolute',
                top: t.spacing.md,
                left: t.spacing.md,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: t.radius.full,
                backgroundColor: t.colors.scrimLight,
              },
              t.mode === 'light' ? t.elevation.subtle : null,
            ]}
          >
            <Icon name="star" size={13} color="highlight" />
            <Text variant="label" style={{ fontSize: 12, lineHeight: 16 }}>
              {d.avgRating > 0 ? d.avgRating.toFixed(1) : 'New'}
            </Text>
          </View>
          {/* Floating favorite button top-right */}
          <View style={{ position: 'absolute', top: t.spacing.sm, right: t.spacing.sm }}>
            <FavoriteButton id={d.id} isFavorite={d.isFavorite} overlay />
          </View>
          {/* Editorial region pill bottom-left over photo */}
          {d.region ? (
            <View
              style={{
                position: 'absolute',
                bottom: t.spacing.md,
                left: t.spacing.md,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                paddingHorizontal: 10,
                paddingVertical: 4,
                borderRadius: t.radius.full,
                backgroundColor: t.colors.scrim,
              }}
            >
              <Icon name="compass-outline" size={12} color="heroText" />
              <Text variant="caption" style={{ color: t.colors.heroText, fontSize: 11, lineHeight: 15 }}>
                {d.region}
              </Text>
            </View>
          ) : null}
        </View>
        <View style={{ padding: t.spacing.md + 2, gap: 6 }}>
          <Text variant="subheading" numberOfLines={2}>{d.name}</Text>
          {meta}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 2 }}>
            <RatingStars value={d.avgRating} size={14} />
            <Text variant="caption" color="textMuted">
              {d.reviewCount > 0 ? `${d.reviewCount} ${d.reviewCount === 1 ? 'review' : 'reviews'}` : 'Be first to review'}
            </Text>
          </View>
        </View>
      </Card>
    );
  }

  return (
    <Card onPress={open} accessibilityLabel={`${d.name}, ${d.region}`} style={{ padding: t.spacing.sm + 2, flexDirection: 'row', gap: t.spacing.md, alignItems: 'center' }}>
      <View style={{ position: 'relative' }}>
        <RemoteImage uri={d.coverImageUrl} alt={d.name} style={{ width: 96, height: 96, borderRadius: t.radius.sm + 2 }} />
        {d.avgRating > 0 ? (
          <View
            style={{
              position: 'absolute',
              bottom: 6,
              left: 6,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 3,
              paddingHorizontal: 7,
              paddingVertical: 2,
              borderRadius: t.radius.full,
              backgroundColor: t.colors.scrimLight,
            }}
          >
            <Icon name="star" size={11} color="highlight" />
            <Text variant="label" style={{ fontSize: 11, lineHeight: 14 }}>{d.avgRating.toFixed(1)}</Text>
          </View>
        ) : null}
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <Text variant="subheading" numberOfLines={2}>{d.name}</Text>
        {meta}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <RatingStars value={d.avgRating} showValue size={13} />
          {d.reviewCount > 0 ? <Text variant="caption" color="textMuted">({d.reviewCount})</Text> : null}
        </View>
      </View>
      <FavoriteButton id={d.id} isFavorite={d.isFavorite} />
    </Card>
  );
}
