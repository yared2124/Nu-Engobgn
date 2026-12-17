import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { en } from '../i18n/en';
import { useTheme, type ColorTokens } from '../theme';
import { Button } from './Button';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

export type StateKind = 'loading' | 'empty' | 'error' | 'offline';

export interface StateViewProps {
  kind: StateKind;
  title?: string;
  body?: string;
  actionLabel?: string;
  onAction?: () => void;
}

/**
 * One component for the four non-success states every data screen needs (GR-4, SRS 12.3).
 * Offline is visually and verbally distinct from empty and error.
 */
export function StateView({ kind, title, body, actionLabel, onAction }: StateViewProps) {
  const t = useTheme();
  const copy = {
    loading: {
      title: en.common.loading,
      body: undefined,
      icon: undefined,
      bg: t.colors.primarySoft,
      iconColor: 'primary' as keyof ColorTokens,
    },
    empty: {
      title: en.states.emptyTitle,
      body: undefined,
      icon: 'compass-outline' as IconName,
      bg: t.colors.primarySoft,
      iconColor: 'primary' as keyof ColorTokens,
    },
    error: {
      title: en.states.errorTitle,
      body: en.states.errorBody,
      icon: 'alert-circle-outline' as IconName,
      bg: t.colors.dangerSoft,
      iconColor: 'dangerText' as keyof ColorTokens,
    },
    offline: {
      title: en.states.offlineTitle,
      body: en.states.offlineBody,
      icon: 'cloud-offline-outline' as IconName,
      bg: t.colors.surfaceRaised,
      iconColor: 'textMuted' as keyof ColorTokens,
    },
  }[kind];

  return (
    <View
      accessibilityLiveRegion="polite"
      style={{
        alignItems: 'center',
        justifyContent: 'center',
        padding: t.spacing.xxl,
        gap: t.spacing.md,
      }}
    >
      {kind === 'loading' ? (
        <ActivityIndicator color={t.colors.primary} size="large" />
      ) : copy.icon ? (
        <View
          style={{
            width: 64,
            height: 64,
            borderRadius: 32,
            backgroundColor: copy.bg,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name={copy.icon} size={30} color={copy.iconColor} />
        </View>
      ) : null}
      <Text variant="heading" style={{ textAlign: 'center' }}>
        {title ?? copy.title}
      </Text>
      {(body ?? copy.body) ? (
        <Text color="textMuted" style={{ textAlign: 'center', maxWidth: 300 }}>
          {body ?? copy.body}
        </Text>
      ) : null}
      {onAction && kind !== 'loading' ? (
        <Button
          label={
            actionLabel ?? (kind === 'error' || kind === 'offline' ? en.common.retry : 'Continue')
          }
          fullWidth={false}
          variant="secondary"
          onPress={onAction}
        />
      ) : null}
    </View>
  );
}
