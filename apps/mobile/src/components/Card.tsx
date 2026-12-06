import React from 'react';
import { Pressable, View, type ViewProps } from 'react-native';
import { useTheme } from '../theme';

export interface CardProps extends ViewProps {
  onPress?: () => void;
  accessibilityLabel?: string;
}

/** Surface with a border (not only a shadow) so cards stay visible in dark mode and on low-end screens. */
export function Card({ onPress, children, style, accessibilityLabel, ...rest }: CardProps) {
  const t = useTheme();
  const container = {
    backgroundColor: t.colors.surface,
    borderColor: t.colors.border,
    borderWidth: 1,
    borderRadius: t.radius.md,
    padding: t.spacing.lg,
  };
  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        style={({ pressed }) => [container, pressed && { backgroundColor: t.colors.primarySoft }, style as object]}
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
