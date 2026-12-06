import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { en } from '../i18n/en';
import { useTheme } from '../theme';
import { Button } from './Button';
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
    loading: { title: en.common.loading, body: undefined },
    empty: { title: en.states.emptyTitle, body: undefined },
    error: { title: en.states.errorTitle, body: en.states.errorBody },
    offline: { title: en.states.offlineTitle, body: en.states.offlineBody },
  }[kind];

  return (
    <View
      accessibilityLiveRegion="polite"
      style={{ alignItems: 'center', justifyContent: 'center', padding: t.spacing.xxl, gap: t.spacing.md }}
    >
      {kind === 'loading' ? <ActivityIndicator color={t.colors.primary} size="large" /> : null}
      <Text variant="heading" style={{ textAlign: 'center' }}>
        {title ?? copy.title}
      </Text>
      {(body ?? copy.body) ? (
        <Text color="textMuted" style={{ textAlign: 'center' }}>
          {body ?? copy.body}
        </Text>
      ) : null}
      {onAction && kind !== 'loading' ? (
        <Button
          label={actionLabel ?? (kind === 'error' || kind === 'offline' ? en.common.retry : 'Continue')}
          fullWidth={false}
          variant="secondary"
          onPress={onAction}
        />
      ) : null}
    </View>
  );
}
