import React from 'react';
import { Pressable, View } from 'react-native';
import { useTheme } from '../theme';
import { Text } from './Text';

export function Segmented<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  const t = useTheme();
  return (
    <View
      accessibilityRole="tablist"
      style={{
        flexDirection: 'row',
        backgroundColor: t.colors.surfaceRaised,
        borderRadius: t.radius.md,
        padding: 4,
        borderWidth: 1,
        borderColor: t.colors.border,
      }}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={o.label}
            onPress={() => onChange(o.value)}
            style={[
              {
                flex: 1,
                minHeight: 40,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: t.radius.sm + 2,
                backgroundColor: active ? t.colors.surface : 'transparent',
              },
              active && t.mode === 'light' ? t.elevation.subtle : null,
            ]}
          >
            <Text variant="label" color={active ? 'primary' : 'textMuted'}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
