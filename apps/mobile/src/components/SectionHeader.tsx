import React from 'react';
import { Pressable, View } from 'react-native';
import { Icon } from './Icon';
import { Text } from './Text';

export function SectionHeader({ title, subtitle, actionLabel, onAction }: { title: string; subtitle?: string; actionLabel?: string; onAction?: () => void }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="heading" accessibilityRole="header">{title}</Text>
        {subtitle ? <Text variant="caption" color="textMuted">{subtitle}</Text> : null}
      </View>
      {actionLabel && onAction ? (
        <Pressable
          onPress={onAction}
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 2, justifyContent: 'center' }}
        >
          <Text variant="label" color="primary">{actionLabel}</Text>
          <Icon name="chevron-forward" size={16} color="primary" />
        </Pressable>
      ) : null}
    </View>
  );
}
