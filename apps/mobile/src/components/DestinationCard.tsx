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
  const meta = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <Icon name="location-outline" size={14} color="textMuted" />
      <Text variant="caption" color="textMuted" numberOfLines={1} style={{ flexShrink: 1 }}>{[d.city, d.region].filter(Boolean).join(', ')}{d.distanceKm != null ? `  ·  ${formatDistance(d.distanceKm)}` : ''}</Text>
    </View>
  );
  if (variant === 'large') {
    return (
      <Card onPress={open} accessibilityLabel={`${d.name}, ${d.region}`} style={{ width, padding: 0, overflow: 'hidden' }}>
        <View>
          <RemoteImage uri={d.coverImageUrl} alt={d.name} style={{ height: 160 }} />
          <View style={{ position: 'absolute', top: 8, right: 8 }}><FavoriteButton id={d.id} isFavorite={d.isFavorite} overlay /></View>
        </View>
        <View style={{ padding: t.spacing.md, gap: 4 }}>
          <Text variant="subheading" numberOfLines={2}>{d.name}</Text>
          {meta}
          <RatingStars value={d.avgRating} showValue />
        </View>
      </Card>
    );
  }
  return (
    <Card onPress={open} accessibilityLabel={`${d.name}, ${d.region}`} style={{ padding: t.spacing.sm, flexDirection: 'row', gap: t.spacing.md, alignItems: 'center' }}>
      <RemoteImage uri={d.coverImageUrl} alt={d.name} style={{ width: 88, height: 88, borderRadius: t.radius.sm }} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="subheading" numberOfLines={2}>{d.name}</Text>
        {meta}
        <RatingStars value={d.avgRating} showValue size={14} />
      </View>
      <FavoriteButton id={d.id} isFavorite={d.isFavorite} />
    </Card>
  );
}
