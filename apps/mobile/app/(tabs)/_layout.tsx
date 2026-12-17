import { Tabs } from 'expo-router';
import type { Icon as PhosphorIcon } from 'phosphor-react-native';
import { CompassIcon } from 'phosphor-react-native/src/icons/Compass';
import { HeartIcon } from 'phosphor-react-native/src/icons/Heart';
import { HouseIcon } from 'phosphor-react-native/src/icons/House';
import { MapTrifoldIcon } from 'phosphor-react-native/src/icons/MapTrifold';
import { UserIcon } from 'phosphor-react-native/src/icons/User';
import React from 'react';
import { Pressable, View } from 'react-native';
import { HeaderBell } from '../../src/components/HeaderBell';
import { Text } from '../../src/components/Text';
import { fontFamily, useTheme } from '../../src/theme';

const TAB_META: Record<string, { label: string; Icon: PhosphorIcon }> = {
  index: { label: 'HOME', Icon: HouseIcon },
  explore: { label: 'EXPLORE', Icon: CompassIcon },
  saved: { label: 'SAVED', Icon: HeartIcon },
  trips: { label: 'TRIPS', Icon: MapTrifoldIcon },
  profile: { label: 'PROFILE', Icon: UserIcon },
};

type TabBarProps = Parameters<NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>>[0];

/**
 * Floating dark frosted-glass bottom pill navigation bar with an expanding lush-green
 * active capsule — matching the Misty Forest & Lush Emerald reference design.
 */
function FloatingGlassTabBar({ state, descriptors, emitter, navigateToTab, insets }: TabBarProps) {
  const t = useTheme();

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        left: 16,
        right: 16,
        bottom: Math.max(insets.bottom, 12),
        alignItems: 'center',
      }}
    >
      <View
        accessibilityRole="tablist"
        style={[
          {
            width: '100%',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: t.colors.glassDark,
            borderWidth: 1,
            borderColor: t.colors.glassDarkBorder,
            borderRadius: t.radius.full,
            paddingHorizontal: 8,
            paddingVertical: 8,
          },
          t.elevation.floating,
        ]}
      >
        {state.routes.map((route, index) => {
          const descriptor = descriptors[route.key];
          const options = descriptor?.options;
          const focused = state.index === index;
          const meta = TAB_META[route.name] ?? { label: route.name.toUpperCase(), Icon: HouseIcon };
          const IconComponent = meta.Icon;

          const onPress = () => {
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!focused && !event.defaultPrevented) {
              navigateToTab(route.key);
            }
          };

          const onLongPress = () => {
            emitter.emit({ type: 'tabLongPress', target: route.key });
          };

          if (focused) {
            return (
              <Pressable
                key={route.key}
                accessibilityRole="tab"
                accessibilityState={{ selected: true }}
                accessibilityLabel={options?.tabBarAccessibilityLabel ?? meta.label}
                onPress={onPress}
                onLongPress={onLongPress}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                  backgroundColor: t.colors.primary,
                  borderRadius: t.radius.full,
                  paddingLeft: 5,
                  paddingRight: 14,
                  paddingVertical: 5,
                  minHeight: 46,
                }}
              >
                <View
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 18,
                    backgroundColor: t.colors.onMedia,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <IconComponent size={19} color={t.colors.primary} weight="fill" />
                </View>
                <Text
                  variant="label"
                  style={{
                    color: t.colors.textOnPrimary,
                    fontSize: 11,
                    lineHeight: 14,
                    letterSpacing: 0.6,
                  }}
                >
                  {meta.label}
                </Text>
              </Pressable>
            );
          }

          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: false }}
              accessibilityLabel={options?.tabBarAccessibilityLabel ?? meta.label}
              onPress={onPress}
              onLongPress={onLongPress}
              style={({ pressed }) => ({
                width: 46,
                height: 46,
                borderRadius: 23,
                backgroundColor: pressed
                  ? 'rgba(255, 255, 255, 0.22)'
                  : 'rgba(255, 255, 255, 0.12)',
                borderWidth: 1,
                borderColor: 'rgba(255, 255, 255, 0.16)',
                alignItems: 'center',
                justifyContent: 'center',
              })}
            >
              <IconComponent size={20} color={t.colors.onMedia} weight="regular" />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const tab = (title: string, bell = true) => ({
  title,
  tabBarAccessibilityLabel: title,
  headerRight: bell ? () => <HeaderBell /> : undefined,
});

export default function TabsLayout() {
  const t = useTheme();
  return (
    <Tabs
      tabBar={(props) => <FloatingGlassTabBar {...props} />}
      screenOptions={{
        headerStyle: { backgroundColor: t.colors.background },
        headerShadowVisible: false,
        headerTitleStyle: { fontFamily: fontFamily.bold, fontSize: 19, color: t.colors.text },
        headerRightContainerStyle: { paddingRight: 12 },
        sceneStyle: { backgroundColor: t.colors.background },
      }}
    >
      <Tabs.Screen name="index" options={{ ...tab('Home', false), headerShown: false }} />
      <Tabs.Screen name="explore" options={tab('Explore')} />
      <Tabs.Screen name="saved" options={tab('Saved')} />
      <Tabs.Screen name="trips" options={{ ...tab('My Trips'), title: 'My Trips' }} />
      <Tabs.Screen name="profile" options={tab('Profile', false)} />
    </Tabs>
  );
}
