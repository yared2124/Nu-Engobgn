import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { useTheme, type ColorTokens } from '../theme';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];
export function Icon({
  name,
  size = 22,
  color = 'text',
}: {
  name: IconName;
  size?: number;
  color?: keyof ColorTokens;
}) {
  const t = useTheme();
  const c = t.colors[color];
  return (
    <Ionicons
      name={name}
      size={size}
      color={typeof c === 'string' ? c : t.colors.text}
      accessible={false}
    />
  );
}
