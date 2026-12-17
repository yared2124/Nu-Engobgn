import { useRouter } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import { SERVICE_TYPE_LABEL, formatPriceRange } from '../lib/format';
import { useTheme } from '../theme';
import type { ServiceSummary } from '../types/api';
import { Card } from './Card';
import { Icon, type IconName } from './Icon';
import { RemoteImage } from './RemoteImage';
import { Text } from './Text';

const TYPE_ICON: Record<ServiceSummary['type'], IconName> = {
  HOTEL: 'bed-outline',
  TOUR_GUIDE: 'person-outline',
  TOUR_PACKAGE: 'compass-outline',
};

export function ServiceCard({ s }: { s: ServiceSummary }) {
  const t = useTheme();
  const router = useRouter();
  const badge =
    s.type === 'HOTEL'
      ? { bg: t.colors.primarySoft, fg: t.colors.primaryOnSoft }
      : s.type === 'TOUR_GUIDE'
        ? { bg: t.colors.accentSoft, fg: t.colors.accentText }
        : { bg: t.colors.highlightSoft, fg: t.colors.status.PENDING.fg };

  return (
    <Card
      onPress={() => router.push({ pathname: '/services/[id]', params: { id: s.id } })}
      accessibilityLabel={`${s.name}, ${SERVICE_TYPE_LABEL[s.type]}`}
      style={{ padding: t.spacing.sm + 2, flexDirection: 'row', gap: t.spacing.md }}
    >
      <RemoteImage
        uri={s.coverImageUrl}
        alt={s.name}
        style={{ width: 100, height: 108, borderRadius: t.radius.sm + 2 }}
      />
      <View style={{ flex: 1, justifyContent: 'space-between', gap: 4 }}>
        <View style={{ gap: 4 }}>
          <View
            style={{
              alignSelf: 'flex-start',
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
              backgroundColor: badge.bg,
              paddingHorizontal: 8,
              paddingVertical: 3,
              borderRadius: t.radius.full,
            }}
          >
            <Icon
              name={TYPE_ICON[s.type]}
              size={12}
              color={
                s.type === 'HOTEL'
                  ? 'primaryOnSoft'
                  : s.type === 'TOUR_GUIDE'
                    ? 'accentText'
                    : t.mode === 'dark'
                      ? 'highlight'
                      : 'highlightText'
              }
            />
            <Text
              variant="overline"
              style={{ color: badge.fg, fontSize: 10, lineHeight: 14, letterSpacing: 0.6 }}
            >
              {SERVICE_TYPE_LABEL[s.type]}
            </Text>
          </View>
          <Text variant="subheading" numberOfLines={2}>
            {s.name}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Text variant="caption" color="textMuted" numberOfLines={1} style={{ flexShrink: 1 }}>
              {s.provider.name}
            </Text>
            {s.provider.isVerified ? (
              <Icon name="checkmark-circle" size={14} color="primary" />
            ) : null}
          </View>
        </View>
        <Text variant="label" color="primary">
          {formatPriceRange(s.priceFromEtb, s.priceToEtb)}
        </Text>
      </View>
    </Card>
  );
}
