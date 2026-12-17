import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, type PressableProps } from 'react-native';
import { useTheme } from '../theme';
import { Text } from './Text';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

export interface ButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  label: string;
  variant?: ButtonVariant;
  loading?: boolean;
  fullWidth?: boolean;
  /** Optional element shown before the label (e.g. an icon). */
  leading?: React.ReactNode;
}

export function Button({
  label,
  variant = 'primary',
  loading,
  disabled,
  fullWidth = true,
  leading,
  onPress,
  ...rest
}: ButtonProps) {
  const t = useTheme();
  const inactive = disabled || loading; // loading also blocks double submit (UX-01)

  const colorsByVariant = {
    primary: {
      bg: t.colors.primary,
      pressed: t.colors.primaryPressed,
      fg: t.colors.textOnPrimary,
      border: 'transparent',
      elevated: true,
    },
    secondary: {
      bg: t.colors.surface,
      pressed: t.colors.primarySoft,
      fg: t.colors.primary,
      border: t.colors.border,
      elevated: false,
    },
    ghost: {
      bg: 'transparent',
      pressed: t.colors.primarySoft,
      fg: t.colors.primary,
      border: 'transparent',
      elevated: false,
    },
    danger: {
      bg: t.colors.danger,
      pressed: t.colors.dangerText,
      fg: t.colors.textOnPrimary,
      border: 'transparent',
      elevated: true,
    },
  }[variant];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        colorsByVariant.elevated && !inactive && t.mode === 'light' ? t.elevation.card : null,
        {
          minHeight: t.touchTarget.min + 4,
          borderRadius: t.radius.full,
          paddingHorizontal: t.spacing.xl,
          backgroundColor: pressed ? colorsByVariant.pressed : colorsByVariant.bg,
          borderColor: colorsByVariant.border,
          opacity: inactive ? 0.5 : 1,
          alignSelf: fullWidth ? 'stretch' : 'flex-start',
          transform: [{ scale: pressed && !inactive ? 0.98 : 1 }],
        },
      ]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator color={colorsByVariant.fg} />
      ) : (
        <View style={styles.row}>
          {leading}
          <Text variant="subheading" style={{ color: colorsByVariant.fg }}>
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center', borderWidth: 1.5 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
