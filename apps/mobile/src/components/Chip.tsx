import React from 'react';
import { Pressable, View } from 'react-native';
import { useTheme } from '../theme';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

export function Chip({
  label,
  selected,
  onPress,
  icon,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: IconName;
}) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        {
          minHeight: 42,
          paddingLeft: icon && !selected ? 6 : t.spacing.lg,
          paddingRight: t.spacing.lg,
          borderRadius: t.radius.full,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          backgroundColor: selected
            ? t.colors.primary
            : pressed
              ? t.colors.surfaceRaised
              : t.colors.surface,
          borderWidth: 1,
          borderColor: selected ? t.colors.primary : t.colors.border,
          transform: [{ scale: pressed ? 0.97 : 1 }],
        },
        t.mode === 'light' ? (selected ? t.elevation.card : t.elevation.subtle) : null,
      ]}
    >
      {icon ? (
        selected ? (
          <Icon name={icon} size={15} color="textOnPrimary" />
        ) : (
          <View
            style={{
              width: 28,
              height: 28,
              borderRadius: 14,
              backgroundColor: t.colors.primarySoft,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon name={icon} size={15} color="primary" />
          </View>
        )
      ) : null}
      <Text variant="label" style={{ color: selected ? t.colors.textOnPrimary : t.colors.text }}>
        {label}
      </Text>
    </Pressable>
  );
}
