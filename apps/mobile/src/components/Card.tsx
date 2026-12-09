import React from 'react';
import { Pressable, View, type ViewProps } from 'react-native';
import { useTheme } from '../theme';

export interface CardProps extends ViewProps {
  onPress?: () => void;
  accessibilityLabel?: string;
}

/** Elevated editorial surface with a crisp hairline border so cards hold depth in both light and dark modes. */
export function Card({ onPress, children, style, accessibilityLabel, ...rest }: CardProps) {
  const t = useTheme();
  const container = {
    backgroundColor: t.colors.surface,
    borderColor: t.colors.border,
    borderWidth: 1,
    borderRadius: t.radius.md,
    padding: t.spacing.lg,
    ...(t.mode === 'light' ? t.elevation.card : t.elevation.none),
  };
  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        style={({ pressed }) => [
          container,
          { transform: [{ scale: pressed ? 0.99 : 1 }] },
          pressed && { backgroundColor: t.colors.surfaceRaised },
          style as object,
        ]}
      >
        {children}
      </Pressable>
    );
  }
  return (
    <View style={[container, style]} {...rest}>
      {children}
    </View>
  );
}
