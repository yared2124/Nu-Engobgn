import { Stack, useRouter } from 'expo-router';
import React from 'react';
import { Pressable, View } from 'react-native';
import { Icon, QueryBoundary, Screen, Text } from '../src/components';
import { useMarkAllRead, useMarkRead, useNotifications } from '../src/features/notifications';
import { timeAgo } from '../src/lib/dates';
import { useAuth } from '../src/state/AuthProvider';
import { useTheme } from '../src/theme';

export default function Notifications() {
  const t = useTheme();
  const router = useRouter();
  const { status } = useAuth();
  const q = useNotifications();
  const markRead = useMarkRead();
  const markAll = useMarkAllRead();
  const items = q.data?.pages.flatMap((p) => p.items) ?? [];
  const unread = items.filter((n) => !n.readAt).length;
  if (status !== 'authed')
    return (
      <Screen>
        <QueryBoundary
          query={{
            isPending: false,
            isError: false,
            error: null,
            data: undefined,
            refetch: () => {},
          }}
          isEmpty
          emptyTitle="Log in to see notifications"
          emptyAction={{ label: 'Log in', onPress: () => router.replace('/(auth)/login') }}
        >
          <View />
        </QueryBoundary>
      </Screen>
    );
  return (
    <Screen onRefresh={() => void q.refetch()} refreshing={q.isRefetching && !q.isPending}>
      <Stack.Screen
        options={{
          headerRight: () =>
            unread > 0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Mark all as read"
                onPress={() => markAll.mutate()}
                style={{ minHeight: 44, justifyContent: 'center' }}
              >
                <Text variant="label" color="primary">
                  Mark all read
                </Text>
              </Pressable>
            ) : null,
        }}
      />
      <QueryBoundary
        query={q}
        isEmpty={items.length === 0}
        emptyTitle="No notifications yet"
        emptyBody="Updates about your booking requests appear here."
      >
        <View style={{ gap: t.spacing.sm }}>
          {items.map((n) => (
            <Pressable
              key={n.id}
              accessibilityRole="button"
              accessibilityLabel={`${n.title}. ${n.body}. ${n.readAt ? 'Read' : 'Unread'}`}
              onPress={() => {
                if (!n.readAt) markRead.mutate(n.id);
                if (n.data?.bookingId)
                  router.push({ pathname: '/bookings/[id]', params: { id: n.data.bookingId } });
              }}
              style={{
                flexDirection: 'row',
                gap: t.spacing.md,
                padding: t.spacing.lg,
                borderRadius: t.radius.md,
                backgroundColor: n.readAt ? t.colors.surface : t.colors.primarySoft,
                borderWidth: 1,
                borderColor: t.colors.border,
              }}
            >
              <Icon
                name={
                  n.type === 'BOOKING_STATUS'
                    ? 'receipt-outline'
                    : n.type === 'REVIEW_MODERATION'
                      ? 'chatbubble-ellipses-outline'
                      : 'notifications-outline'
                }
                size={22}
                color="primary"
              />
              <View style={{ flex: 1, gap: 2 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                  <Text variant="subheading" style={{ flex: 1 }}>
                    {n.title}
                  </Text>
                  {!n.readAt ? (
                    <View
                      accessible={false}
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: 5,
                        backgroundColor: t.colors.accent,
                        marginTop: 6,
                      }}
                    />
                  ) : null}
                </View>
                <Text color="textMuted">{n.body}</Text>
                <Text variant="caption" color="textMuted">
                  {timeAgo(n.createdAt)}
                </Text>
              </View>
            </Pressable>
          ))}
        </View>
      </QueryBoundary>
    </Screen>
  );
}
