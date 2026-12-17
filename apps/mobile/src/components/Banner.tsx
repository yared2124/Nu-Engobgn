import React from 'react';
import { View } from 'react-native';
import { useTheme, type ColorTokens } from '../theme';
import { Button } from './Button';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

export type BannerKind = 'info' | 'warning' | 'danger' | 'success' | 'offline';

export function Banner({
  kind = 'info',
  title,
  message,
  actionLabel,
  onAction,
}: {
  kind?: BannerKind;
  title?: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const t = useTheme();
  const map: Record<
    BannerKind,
    { bg: string; fg: string; accent: string; icon: IconName; iconColor: keyof ColorTokens }
  > = {
    info: {
      bg: t.colors.primarySoft,
      fg: t.colors.primaryOnSoft,
      accent: t.colors.primary,
      icon: 'information-circle',
      iconColor: 'primary',
    },
    success: {
      bg: t.colors.primarySoft,
      fg: t.colors.primaryOnSoft,
      accent: t.colors.primary,
      icon: 'checkmark-circle',
      iconColor: 'primary',
    },
    warning: {
      bg: t.colors.status.PENDING.bg,
      fg: t.colors.status.PENDING.fg,
      accent: t.colors.highlight,
      icon: 'alert-circle',
      iconColor: t.mode === 'dark' ? 'highlight' : 'accentText',
    },
    danger: {
      bg: t.colors.dangerSoft,
      fg: t.colors.dangerText,
      accent: t.colors.danger,
      icon: 'warning',
      iconColor: 'dangerText',
    },
    offline: {
      bg: t.colors.status.CANCELLED.bg,
      fg: t.colors.status.CANCELLED.fg,
      accent: t.colors.textMuted,
      icon: 'cloud-offline',
      iconColor: 'textMuted',
    },
  };
  const s = map[kind];
  return (
    <View
      accessibilityRole="alert"
      style={{
        backgroundColor: s.bg,
        borderRadius: t.radius.md,
        borderLeftWidth: 3.5,
        borderLeftColor: s.accent,
        padding: t.spacing.md + 2,
        gap: t.spacing.sm,
      }}
    >
      <View style={{ flexDirection: 'row', gap: t.spacing.sm + 2, alignItems: 'flex-start' }}>
        <View style={{ paddingTop: 2 }}>
          <Icon name={s.icon} size={20} color={s.iconColor} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          {title ? (
            <Text variant="bodyStrong" style={{ color: s.fg }}>
              {title}
            </Text>
          ) : null}
          <Text variant="caption" style={{ color: s.fg }}>
            {message}
          </Text>
        </View>
      </View>
      {actionLabel && onAction ? (
        <Button label={actionLabel} variant="secondary" fullWidth={false} onPress={onAction} />
      ) : null}
    </View>
  );
}
