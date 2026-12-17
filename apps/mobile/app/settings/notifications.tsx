import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import React from 'react';
import { Alert, Switch, View } from 'react-native';
import { errorMessage } from '../../src/api/client';
import { api } from '../../src/api/endpoints';
import { Banner, Button, Card, QueryBoundary, Screen, Text } from '../../src/components';
import { enablePushNotifications } from '../../src/features/notifications';
import { useAuth } from '../../src/state/AuthProvider';
import { useTheme } from '../../src/theme';

export default function NotificationSettings() {
  const t = useTheme();
  const qc = useQueryClient();
  const { status } = useAuth();
  const prefs = useQuery({
    queryKey: ['me', 'preferences'],
    queryFn: api.users.preferences,
    enabled: status === 'authed',
  });
  const save = useMutation({
    mutationFn: api.users.updatePreferences,
    onSuccess: (p) => qc.setQueryData(['me', 'preferences'], p),
    onError: (e) => Alert.alert('Could not save', errorMessage(e)),
  });
  if (status !== 'authed')
    return (
      <Screen>
        <Banner kind="warning" message="Log in to manage notifications." />
      </Screen>
    );
  return (
    <Screen>
      <QueryBoundary query={prefs}>
        <Card style={{ gap: t.spacing.lg }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.md }}>
            <View style={{ flex: 1 }}>
              <Text variant="subheading">Booking updates</Text>
              <Text variant="caption" color="textMuted">
                Always on. You need these to know when a request is confirmed or declined.
              </Text>
            </View>
            <Switch
              accessibilityLabel="Booking updates, always on"
              value
              disabled
              trackColor={{ true: t.colors.primary }}
            />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.md }}>
            <View style={{ flex: 1 }}>
              <Text variant="subheading">Tips and offers</Text>
              <Text variant="caption" color="textMuted">
                Occasional travel ideas. Off unless you turn it on.
              </Text>
            </View>
            <Switch
              accessibilityLabel="Tips and offers"
              value={!!prefs.data?.promotions}
              onValueChange={(v) => save.mutate({ promotions: v })}
              trackColor={{ true: t.colors.primary }}
            />
          </View>
        </Card>
        <Card style={{ gap: t.spacing.md }}>
          <Text variant="heading">Push notifications</Text>
          <Text color="textMuted">
            Get a ping on this phone when your booking status changes. Messages never include your
            contact details.
          </Text>
          <Button
            label="Turn on push notifications"
            onPress={async () =>
              Alert.alert(
                (await enablePushNotifications())
                  ? 'Push notifications are on'
                  : 'Push notifications are off',
                'You can change this any time in your phone settings. In-app notifications always work.',
              )
            }
          />
        </Card>
      </QueryBoundary>
    </Screen>
  );
}
