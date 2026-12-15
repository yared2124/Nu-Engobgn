import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, View } from 'react-native';
import { useUnreadCount } from '../features/notifications';
import { useRequireAuth } from '../state/AuthProvider';
import { useTheme } from '../theme';
import { Icon } from './Icon';
import { Text } from './Text';

export function HeaderBell() {
  const t = useTheme();
  const router = useRouter();
  const requireAuth = useRequireAuth();
  const { data: count = 0 } = useUnreadCount();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={count > 0 ? `Notifications, ${count} unread` : 'Notifications'}
      onPress={() => requireAuth({ returnTo: '/notifications' }) && router.push('/notifications')}
      style={({ pressed }) => ({
        width: 46,
        height: 46,
        alignItems: 'center',
        justifyContent: 'center',
        transform: [{ scale: pressed ? 0.94 : 1 }],
      })}
    >
      <View
        style={[
          {
            width: 42,
            height: 42,
            borderRadius: 21,
            backgroundColor: t.colors.surface,
            borderWidth: 1,
            borderColor: t.colors.border,
            alignItems: 'center',
            justifyContent: 'center',
          },
          t.mode === 'light' ? t.elevation.subtle : null,
        ]}
      >
        <Icon name="notifications-outline" size={21} color="text" />
      </View>
      {count > 0 ? (
        <View
          style={{
            position: 'absolute',
            top: 3,
            right: 2,
            minWidth: 18,
            height: 18,
            borderRadius: 9,
            backgroundColor: t.colors.accent,
            borderWidth: 2,
            borderColor: t.colors.surface,
            alignItems: 'center',
            justifyContent: 'center',
            paddingHorizontal: 4,
          }}
        >
          <Text variant="caption" style={{ color: t.colors.onMedia, fontSize: 10, lineHeight: 13 }}>
            {count > 9 ? '9+' : count}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}
