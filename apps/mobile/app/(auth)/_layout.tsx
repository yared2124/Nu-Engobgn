import { Stack } from 'expo-router';
import React from 'react';
import { fontFamily, useTheme } from '../../src/theme';

export default function AuthLayout() {
  const t = useTheme();
  return (
    <Stack
      screenOptions={{
        title: '',
        headerStyle: { backgroundColor: t.colors.background },
        headerTintColor: t.colors.primary,
        headerShadowVisible: false,
        headerTitleStyle: { fontFamily: fontFamily.semibold },
        contentStyle: { backgroundColor: t.colors.background },
      }}
    />
  );
}
