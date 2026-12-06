import React from 'react';
import { Pressable } from 'react-native';
import { useTheme } from '../theme';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

export function Chip({ label, selected, onPress, icon }: { label: string; selected?: boolean; onPress?: () => void; icon?: IconName }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      accessibilityLabel={label}
      onPress={onPress}
      style={{
        minHeight: 40, paddingHorizontal: t.spacing.lg, borderRadius: t.radius.full, flexDirection: 'row', alignItems: 'center', gap: 6,
        backgroundColor: selected ? t.colors.primary : t.colors.surface, borderWidth: 1, borderColor: selected ? t.colors.primary : t.colors.border,
      }}
    >
      {icon ? <Icon name={icon} size={16} color={selected ? 'textOnPrimary' : 'textMuted'} /> : null}
      <Text variant="label" style={{ color: selected ? t.colors.textOnPrimary : t.colors.text }}>{label}</Text>
    </Pressable>
  );
}
