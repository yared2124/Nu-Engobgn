import React, { useState } from 'react';
import { Pressable, TextInput, View, type TextInputProps } from 'react-native';
import { useTheme } from '../theme';
import { Icon } from './Icon';
import { Text } from './Text';

export interface TextFieldProps extends TextInputProps {
  label: string;
  error?: string;
  hint?: string;
  /** Adds a show/hide toggle for passwords. */
  passwordToggle?: boolean;
}

/** Labelled input with field-level error (UX-01). The label is always visible; the placeholder is only an example. */
export function TextField({
  label,
  error,
  hint,
  style,
  passwordToggle,
  secureTextEntry,
  multiline,
  ...rest
}: TextFieldProps) {
  const t = useTheme();
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);
  const borderColor = error ? t.colors.danger : focused ? t.colors.focusRing : t.colors.border;
  const secure = passwordToggle ? hidden : secureTextEntry;
  return (
    <View style={{ gap: t.spacing.xs + 2 }}>
      <Text variant="label">{label}</Text>
      <View>
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={t.colors.textMuted}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          secureTextEntry={secure}
          multiline={multiline}
          textAlignVertical={multiline ? 'top' : 'center'}
          style={[
            t.typography.body,
            {
              minHeight: multiline ? 116 : t.touchTarget.min + 4,
              color: t.colors.text,
              backgroundColor: t.colors.surface,
              borderColor,
              borderWidth: focused || error ? 2 : 1,
              borderRadius: multiline ? t.radius.md : t.radius.full,
              paddingHorizontal: t.spacing.lg,
              paddingVertical: multiline ? t.spacing.md : 0,
              paddingRight: passwordToggle ? 52 : t.spacing.lg,
            },
            style,
          ]}
          {...rest}
        />
        {passwordToggle ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
            onPress={() => setHidden((h) => !h)}
            style={{
              position: 'absolute',
              right: 4,
              top: 2,
              width: 48,
              height: 48,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon name={hidden ? 'eye-outline' : 'eye-off-outline'} size={22} color="textMuted" />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <Text variant="caption" color="dangerText" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : hint ? (
        <Text variant="caption" color="textMuted">
          {hint}
        </Text>
      ) : null}
    </View>
  );
}
