import React from 'react';
import { View } from 'react-native';
import { useTheme } from '../theme';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

export function InfoRow({
  icon,
  label,
  value,
}: {
  icon: IconName;
  label: string;
  value: string | null | undefined;
}) {
  const t = useTheme();
  if (!value) return null;
  return (
    <View
      style={{ flexDirection: 'row', gap: t.spacing.md, alignItems: 'flex-start' }}
      accessible
      accessibilityLabel={`${label}: ${value}`}
    >
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: t.radius.full,
          backgroundColor: t.colors.primarySoft,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon name={icon} size={19} color="primary" />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="label" color="textMuted">
          {label}
        </Text>
        <Text>{value}</Text>
      </View>
    </View>
  );
}
