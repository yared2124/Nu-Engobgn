import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { api } from '../api/endpoints';
import { keys } from '../lib/keys';
import { useAuth } from '../state/AuthProvider';

export function useNotifications() {
  const { status } = useAuth();
  return useInfiniteQuery({
    queryKey: keys.notifications,
    queryFn: ({ pageParam }) => api.notifications.list(pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    enabled: status === 'authed',
  });
}
/** Polls while signed in so the bell badge updates after an admin decision. */
export function useUnreadCount() {
  const { status } = useAuth();
  return useQuery({
    queryKey: keys.unread,
    queryFn: api.notifications.unreadCount,
    enabled: status === 'authed',
    refetchInterval: 20_000,
    select: (d) => d.count,
  });
}
export function useMarkRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.notifications.markRead(id),
    onSuccess: () => void qc.invalidateQueries({ queryKey: keys.notifications }),
  });
}
export function useMarkAllRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.notifications.markAllRead,
    onSuccess: () => void qc.invalidateQueries({ queryKey: keys.notifications }),
  });
}

/**
 * Asks for push permission only after the user understood why (call from a button, never on launch) and registers the
 * device token for the signed-in user (FR-NOT-03). Returns true when notifications are enabled.
 */
export async function enablePushNotifications(): Promise<boolean> {
  try {
    const Notifications = await import('expo-notifications');
    const current = await Notifications.getPermissionsAsync();
    const granted = current.granted || (await Notifications.requestPermissionsAsync()).granted;
    if (!granted || !Device.isDevice) return granted;
    const { data } = await Notifications.getExpoPushTokenAsync();
    await api.users.addDeviceToken({
      token: data,
      platform: Platform.OS === 'ios' ? 'IOS' : 'ANDROID',
    });
    return true;
  } catch {
    return false; // missing projectId in Expo Go, or offline: the in-app list still works
  }
}
