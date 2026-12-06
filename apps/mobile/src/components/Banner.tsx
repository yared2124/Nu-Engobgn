import React from 'react';
import { View } from 'react-native';
import { useTheme } from '../theme';
import { Button } from './Button';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

export type BannerKind = 'info' | 'warning' | 'danger' | 'success' | 'offline';

export function Banner({ kind = 'info', title, message, actionLabel, onAction }: { kind?: BannerKind; title?: string; message: string; actionLabel?: string; onAction?: () => void }) {
  const t = useTheme();
  const s = {
    info: { bg: t.colors.primarySoft, fg: t.colors.primaryOnSoft, icon: 'information-circle' as IconName },
    success: { bg: t.colors.primarySoft, fg: t.colors.primaryOnSoft, icon: 'checkmark-circle' as IconName },
    warning: { bg: t.colors.status.PENDING.bg, fg: t.colors.status.PENDING.fg, icon: 'alert-circle' as IconName },
    danger: { bg: t.colors.dangerSoft, fg: t.colors.dangerText, icon: 'warning' as IconName },
    offline: { bg: t.colors.status.CANCELLED.bg, fg: t.colors.status.CANCELLED.fg, icon: 'cloud-offline' as IconName },
  }[kind];
  return (
    <View accessibilityRole="alert" style={{ backgroundColor: s.bg, borderRadius: t.radius.md, padding: t.spacing.md, gap: t.spacing.sm }}>
      <View style={{ flexDirection: 'row', gap: t.spacing.sm, alignItems: 'flex-start' }}>
        <View style={{ paddingTop: 2 }}><Icon name={s.icon} size={20} color="text" /></View>
        <View style={{ flex: 1 }}>
          {title ? <Text variant="bodyStrong" style={{ color: s.fg }}>{title}</Text> : null}
          <Text variant="caption" style={{ color: s.fg }}>{message}</Text>
        </View>
      </View>
      {actionLabel && onAction ? <Button label={actionLabel} variant="secondary" fullWidth={false} onPress={onAction} /> : null}
    </View>
  );
}
