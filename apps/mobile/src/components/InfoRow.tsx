import React from 'react';
import { View } from 'react-native';
import { useTheme } from '../theme';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

export function InfoRow({ icon, label, value }: { icon: IconName; label: string; value: string | null | undefined }) {
  const t = useTheme();
  if (!value) return null;
  return (
    <View style={{ flexDirection: 'row', gap: t.spacing.md, alignItems: 'flex-start' }} accessible accessibilityLabel={`${label}: ${value}`}>
      <View style={{ paddingTop: 2 }}><Icon name={icon} size={20} color="primary" /></View>
      <View style={{ flex: 1 }}>
        <Text variant="label" color="textMuted">{label}</Text>
        <Text>{value}</Text>
      </View>
    </View>
  );
}
