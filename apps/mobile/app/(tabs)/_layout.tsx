import { Tabs } from 'expo-router';
import type { Icon as PhosphorIcon } from 'phosphor-react-native';
import { CompassIcon } from 'phosphor-react-native/src/icons/Compass';
import { HeartIcon } from 'phosphor-react-native/src/icons/Heart';
import { HouseIcon } from 'phosphor-react-native/src/icons/House';
import { MapTrifoldIcon } from 'phosphor-react-native/src/icons/MapTrifold';
import { UserIcon } from 'phosphor-react-native/src/icons/User';
import React from 'react';
import { View } from 'react-native';
import { HeaderBell } from '../../src/components/HeaderBell';
import { fontFamily, useTheme } from '../../src/theme';

function TabIcon({ IconComponent, focused }: { IconComponent: PhosphorIcon; focused: boolean }) {
  const t = useTheme();
  return (
    <View
      style={{
        paddingHorizontal: 14,
        paddingVertical: 4,
        borderRadius: t.radius.full,
        backgroundColor: focused ? t.colors.primarySoft : 'transparent',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <IconComponent
        size={22}
        color={focused ? t.colors.primary : t.colors.textMuted}
        weight={focused ? 'fill' : 'regular'}
      />
    </View>
  );
}

const tab = (title: string, IconComponent: PhosphorIcon, bell = true) => ({
  title,
  tabBarIcon: ({ focused }: { focused: boolean }) => <TabIcon IconComponent={IconComponent} focused={focused} />,
  tabBarAccessibilityLabel: title,
  headerRight: bell ? () => <HeaderBell /> : undefined,
});

export default function TabsLayout() {
  const t = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: t.colors.background },
        headerShadowVisible: false,
        headerTitleStyle: { fontFamily: fontFamily.bold, fontSize: 18, color: t.colors.text },
        tabBarActiveTintColor: t.colors.primary,
        tabBarInactiveTintColor: t.colors.textMuted,
        tabBarStyle: {
          backgroundColor: t.colors.surface,
          borderTopColor: t.colors.border,
          borderTopWidth: 1,
          minHeight: 66,
          paddingBottom: 8,
          paddingTop: 8,
        },
        tabBarLabelStyle: { fontFamily: fontFamily.semibold, fontSize: 11, marginTop: 2 },
        sceneStyle: { backgroundColor: t.colors.background },
      }}
    >
      <Tabs.Screen name="index" options={{ ...tab('Home', HouseIcon), headerTitle: 'Nu Engobgn' }} />
      <Tabs.Screen name="explore" options={tab('Explore', CompassIcon)} />
      <Tabs.Screen name="saved" options={tab('Saved', HeartIcon)} />
      <Tabs.Screen name="trips" options={{ ...tab('My Trips', MapTrifoldIcon), title: 'My Trips' }} />
      <Tabs.Screen name="profile" options={tab('Profile', UserIcon, false)} />
    </Tabs>
  );
}
