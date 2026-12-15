import React from 'react';
import { Pressable, View } from 'react-native';
import { useTheme } from '../theme';
import { Text } from './Text';

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  variant = 'pill',
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  variant?: 'pill' | 'underline';
}) {
  const t = useTheme();

  if (variant === 'underline') {
    return (
      <View
        accessibilityRole="tablist"
        style={{
          flexDirection: 'row',
          borderBottomWidth: 1,
          borderBottomColor: t.colors.border,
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
              style={{
                flex: 1,
                minHeight: 44,
                alignItems: 'center',
                justifyContent: 'center',
                borderBottomWidth: 2.5,
                borderBottomColor: active ? t.colors.primary : 'transparent',
                marginBottom: -1,
                paddingVertical: 10,
              }}
            >
              <Text variant="label" color={active ? 'primary' : 'textMuted'}>
                {o.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    );
  }

  return (
    <View
      accessibilityRole="tablist"
      style={{
        flexDirection: 'row',
        backgroundColor: t.colors.surfaceRaised,
        borderRadius: t.radius.full,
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
                borderRadius: t.radius.full,
                backgroundColor: active ? t.colors.surface : 'transparent',
              },
              active && t.mode === 'light' ? t.elevation.subtle : null,
            ]}
          >
            <Text variant="label" color={active ? 'primary' : 'textMuted'}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
