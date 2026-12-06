import React from 'react';
import { Pressable, View } from 'react-native';
import { useTheme } from '../theme';
import { Text } from './Text';

export function Segmented<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  const t = useTheme();
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', backgroundColor: t.colors.primarySoft, borderRadius: t.radius.md, padding: 3 }}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable key={o.value} accessibilityRole="tab" accessibilityState={{ selected: active }} accessibilityLabel={o.label} onPress={() => onChange(o.value)}
            style={{ flex: 1, minHeight: 42, alignItems: 'center', justifyContent: 'center', borderRadius: t.radius.sm + 1, backgroundColor: active ? t.colors.surface : 'transparent', borderWidth: active ? 1 : 0, borderColor: t.colors.border }}>
            <Text variant="label" color={active ? 'primary' : 'textMuted'}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
