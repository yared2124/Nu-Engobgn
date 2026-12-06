import { Tabs } from 'expo-router';
import React from 'react';
import { HeaderBell } from '../../src/components/HeaderBell';
import { Icon, type IconName } from '../../src/components/Icon';
import { fontFamily, useTheme } from '../../src/theme';

const tab = (title: string, icon: IconName, iconActive: IconName, bell = true) => ({
  title,
  tabBarIcon: ({ focused }: { focused: boolean }) => <Icon name={focused ? iconActive : icon} size={24} color={focused ? 'primary' : 'textMuted'} />,
  tabBarAccessibilityLabel: title,
  headerRight: bell ? () => <HeaderBell /> : undefined,
});

export default function TabsLayout() {
  const t = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: t.colors.surface }, headerShadowVisible: false, headerTitleStyle: { fontFamily: fontFamily.bold, color: t.colors.text },
        tabBarActiveTintColor: t.colors.primary, tabBarInactiveTintColor: t.colors.textMuted,
        tabBarStyle: { backgroundColor: t.colors.surface, borderTopColor: t.colors.border, minHeight: 60, paddingBottom: 6, paddingTop: 6 },
        tabBarLabelStyle: { fontFamily: fontFamily.medium, fontSize: 12 },
        sceneStyle: { backgroundColor: t.colors.background },
      }}
    >
      <Tabs.Screen name="index" options={tab('Home', 'home-outline', 'home')} />
      <Tabs.Screen name="explore" options={tab('Explore', 'compass-outline', 'compass')} />
      <Tabs.Screen name="saved" options={tab('Saved', 'heart-outline', 'heart')} />
      <Tabs.Screen name="trips" options={{ ...tab('My Trips', 'map-outline', 'map'), title: 'My Trips' }} />
      <Tabs.Screen name="profile" options={tab('Profile', 'person-outline', 'person', false)} />
    </Tabs>
  );
}
