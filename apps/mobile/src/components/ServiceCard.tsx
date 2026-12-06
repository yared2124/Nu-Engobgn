import { useRouter } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import { SERVICE_TYPE_LABEL, formatPriceRange } from '../lib/format';
import { useTheme } from '../theme';
import type { ServiceSummary } from '../types/api';
import { Card } from './Card';
import { Icon } from './Icon';
import { RemoteImage } from './RemoteImage';
import { Text } from './Text';

export function ServiceCard({ s }: { s: ServiceSummary }) {
  const t = useTheme();
  const router = useRouter();
  return (
    <Card onPress={() => router.push({ pathname: '/services/[id]', params: { id: s.id } })} accessibilityLabel={`${s.name}, ${SERVICE_TYPE_LABEL[s.type]}`} style={{ padding: t.spacing.sm, flexDirection: 'row', gap: t.spacing.md }}>
      <RemoteImage uri={s.coverImageUrl} alt={s.name} style={{ width: 96, height: 96, borderRadius: t.radius.sm }} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="label" color="primary">{SERVICE_TYPE_LABEL[s.type]}</Text>
        <Text variant="subheading" numberOfLines={2}>{s.name}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Text variant="caption" color="textMuted" numberOfLines={1} style={{ flexShrink: 1 }}>{s.provider.name}</Text>
          {s.provider.isVerified ? <Icon name="checkmark-circle" size={14} color="primary" /> : null}
        </View>
        <Text variant="caption" color="textMuted">{formatPriceRange(s.priceFromEtb, s.priceToEtb)}</Text>
      </View>
    </Card>
  );
}
