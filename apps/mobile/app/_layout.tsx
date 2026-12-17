import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans';
import {
  NotoSansEthiopic_400Regular,
  NotoSansEthiopic_700Bold,
} from '@expo-google-fonts/noto-sans-ethiopic';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { useOfflineAutoRefresh } from '../src/features/offline/hooks';
import { AuthProvider } from '../src/state/AuthProvider';
import { NetworkProvider } from '../src/state/NetworkProvider';
import { persistOptions, queryClient } from '../src/state/queryClient';
import { SettingsProvider, useSettings } from '../src/state/SettingsProvider';
import { ThemeProvider, fontFamily, useTheme } from '../src/theme';

void SplashScreen.preventAutoHideAsync();

function Shell() {
  const t = useTheme();
  useOfflineAutoRefresh();
  return (
    <>
      <StatusBar style={t.mode === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: t.colors.background },
          headerTintColor: t.colors.primary,
          headerTitleStyle: { fontFamily: fontFamily.bold, color: t.colors.text },
          headerShadowVisible: false,
          headerBackTitle: 'Back',
          contentStyle: { backgroundColor: t.colors.background },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="destination/[id]" options={{ title: '' }} />
        <Stack.Screen
          name="reviews/new"
          options={{ title: 'Your review', presentation: 'modal' }}
        />
        <Stack.Screen name="reviews/all" options={{ title: 'Reviews' }} />
        <Stack.Screen name="trips/new" options={{ title: 'New trip', presentation: 'modal' }} />
        <Stack.Screen name="trips/[id]/index" options={{ title: 'Trip' }} />
        <Stack.Screen
          name="trips/[id]/edit"
          options={{ title: 'Edit trip', presentation: 'modal' }}
        />
        <Stack.Screen name="trips/add-destination" options={{ title: 'Add a place' }} />
        <Stack.Screen
          name="trips/add-to"
          options={{ title: 'Add to a trip', presentation: 'modal' }}
        />
        <Stack.Screen
          name="trips/item"
          options={{ title: 'Visit details', presentation: 'modal' }}
        />
        <Stack.Screen name="services/index" options={{ title: 'Hotels, guides and tours' }} />
        <Stack.Screen name="services/[id]" options={{ title: '' }} />
        <Stack.Screen name="bookings/new" options={{ title: 'Booking request' }} />
        <Stack.Screen name="bookings/index" options={{ title: 'My bookings' }} />
        <Stack.Screen name="bookings/[id]" options={{ title: 'Booking' }} />
        <Stack.Screen name="notifications" options={{ title: 'Notifications' }} />
        <Stack.Screen name="settings/edit-profile" options={{ title: 'Edit profile' }} />
        <Stack.Screen name="settings/offline" options={{ title: 'Offline guides' }} />
        <Stack.Screen name="settings/notifications" options={{ title: 'Notification settings' }} />
        <Stack.Screen name="settings/privacy" options={{ title: 'Privacy and terms' }} />
        <Stack.Screen name="settings/delete-account" options={{ title: 'Delete account' }} />
        <Stack.Screen name="settings/dev" options={{ title: 'Developer tools' }} />
      </Stack>
    </>
  );
}

function ThemedApp() {
  const { settings, update } = useSettings();
  return (
    <ThemeProvider
      preference={settings.themeMode}
      onPreferenceChange={(themeMode) => update({ themeMode })}
    >
      <AuthProvider>
        <Shell />
      </AuthProvider>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  const [loaded] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    NotoSansEthiopic_400Regular,
    NotoSansEthiopic_700Bold,
  });
  useEffect(() => {
    if (loaded) void SplashScreen.hideAsync();
  }, [loaded]);
  if (!loaded) return null;
  return (
    <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
      <NetworkProvider>
        <SettingsProvider>
          <ThemedApp />
        </SettingsProvider>
      </NetworkProvider>
    </PersistQueryClientProvider>
  );
}
