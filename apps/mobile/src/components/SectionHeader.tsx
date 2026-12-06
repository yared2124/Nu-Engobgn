import React from 'react';
import { Pressable, View } from 'react-native';
import { Text } from './Text';

export function SectionHeader({ title, actionLabel, onAction }: { title: string; actionLabel?: string; onAction?: () => void }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      <Text variant="heading" accessibilityRole="header">{title}</Text>
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} accessibilityRole="button" accessibilityLabel={actionLabel} style={{ minHeight: 44, justifyContent: 'center' }}>
          <Text variant="label" color="primary">{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
