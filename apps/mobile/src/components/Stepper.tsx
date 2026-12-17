import React from 'react';
import { Pressable, View } from 'react-native';
import { useTheme } from '../theme';
import { Icon } from './Icon';
import { Text } from './Text';

export function Stepper({
  label,
  value,
  min = 1,
  max = 99,
  onChange,
  error,
}: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  onChange: (v: number) => void;
  error?: string;
}) {
  const t = useTheme();
  const btn = (name: 'remove' | 'add', next: number, disabled: boolean) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name === 'add' ? `Increase ${label}` : `Decrease ${label}`}
      disabled={disabled}
      onPress={() => onChange(next)}
      style={{
        width: 48,
        height: 48,
        borderRadius: t.radius.md,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: t.colors.border,
        backgroundColor: t.colors.surface,
        opacity: disabled ? 0.4 : 1,
      }}
    >
      <Icon name={name} size={22} color="primary" />
    </Pressable>
  );
  return (
    <View style={{ gap: t.spacing.xs }}>
      <Text variant="label">{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.lg }}>
        {btn('remove', value - 1, value <= min)}
        <Text
          variant="heading"
          accessibilityLiveRegion="polite"
          style={{ minWidth: 32, textAlign: 'center' }}
        >
          {value}
        </Text>
        {btn('add', value + 1, value >= max)}
      </View>
      {error ? (
        <Text variant="caption" color="dangerText">
          {error}
        </Text>
      ) : (
        <Text variant="caption" color="textMuted">
          Maximum {max}
        </Text>
      )}
    </View>
  );
}
