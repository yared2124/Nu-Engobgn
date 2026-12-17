import React from 'react';
import { Text as RNText, type TextProps as RNTextProps } from 'react-native';
import { useTheme, type TextVariant, type ColorTokens } from '../theme';

type ColorName = 'text' | 'textMuted' | 'primary' | 'accentText' | 'dangerText' | 'textOnPrimary';

export interface TextProps extends RNTextProps {
  variant?: TextVariant;
  color?: ColorName | keyof ColorTokens;
}

/** The only text component screens should use, so type scale, colour and font scaling stay consistent. */
export function Text({ variant = 'body', color = 'text', style, ...rest }: TextProps) {
  const t = useTheme();
  const resolved = t.colors[color as keyof ColorTokens];
  return (
    <RNText
      allowFontScaling
      maxFontSizeMultiplier={2} // supports up to 200% system font size (UX-04)
      style={[
        t.typography[variant],
        { color: typeof resolved === 'string' ? resolved : t.colors.text },
        style,
      ]}
      {...rest}
    />
  );
}
