import React from 'react';
import { Pressable, View } from 'react-native';
import { useTheme } from '../theme';
import { Icon } from './Icon';
import { Text } from './Text';

/** Read-only when `onChange` is missing; otherwise an accessible 1-5 picker with 44 dp targets. */
export function RatingStars({
  value,
  onChange,
  size = 16,
  showValue,
}: {
  value: number;
  onChange?: (v: number) => void;
  size?: number;
  showValue?: boolean;
}) {
  const t = useTheme();
  const stars = [1, 2, 3, 4, 5];
  if (!onChange) {
    return (
      <View
        accessible
        accessibilityLabel={value > 0 ? `Rated ${value.toFixed(1)} out of 5` : 'No ratings yet'}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}
      >
        {stars.map((s) => (
          <Icon
            key={s}
            name={value >= s - 0.25 ? 'star' : value >= s - 0.75 ? 'star-half' : 'star-outline'}
            size={size}
            color="highlight"
          />
        ))}
        {showValue ? (
          <Text variant="caption" color="textMuted" style={{ marginLeft: 4 }}>
            {value > 0 ? value.toFixed(1) : 'New'}
          </Text>
        ) : null}
      </View>
    );
  }
  return (
    <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: t.spacing.xs }}>
      {stars.map((s) => (
        <Pressable
          key={s}
          accessibilityRole="radio"
          accessibilityLabel={`${s} star${s > 1 ? 's' : ''}`}
          accessibilityState={{ selected: value === s }}
          onPress={() => onChange(s)}
          style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
        >
          <Icon name={value >= s ? 'star' : 'star-outline'} size={32} color="highlight" />
        </Pressable>
      ))}
    </View>
  );
}
