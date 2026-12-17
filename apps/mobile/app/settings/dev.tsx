import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Switch, View } from 'react-native';
import { isSimulatedOffline, setSimulatedOffline } from '../../src/api/devControls';
import { api } from '../../src/api/endpoints';
import { resetMockDatabase } from '../../src/api/transport';
import { Banner, Button, Card, Screen, StatusBadge, Text } from '../../src/components';
import { USE_MOCK } from '../../src/config';
import { confirm } from '../../src/lib/alert';
import { useAuth } from '../../src/state/AuthProvider';
import { purgeUserData } from '../../src/state/queryClient';
import { useTheme } from '../../src/theme';

/** MOCK MODE ONLY. Plays the admin dashboard and background jobs so every status and notification can be tested. */
export default function DevTools() {
  const t = useTheme();
  const router = useRouter();
  const qc = useQueryClient();
  const { signOut, status } = useAuth();
  const [offline, setOffline] = useState(isSimulatedOffline());
  const bookings = useQuery({
    queryKey: ['dev', 'bookings'],
    queryFn: () => api.bookings.list(),
    enabled: status === 'authed' && USE_MOCK,
  });
  const pending = useQuery({
    queryKey: ['dev', 'reviews'],
    queryFn: api.dev.pendingReviews,
    enabled: USE_MOCK,
  });
  useEffect(() => {
    setSimulatedOffline(offline);
  }, [offline]);
  if (!USE_MOCK)
    return (
      <Screen>
        <Banner
          kind="info"
          message="Developer tools are only available with mock data (EXPO_PUBLIC_USE_MOCK=true)."
        />
      </Screen>
    );

  const refreshAll = () => {
    void qc.invalidateQueries();
  };
  const act = async (fn: () => Promise<unknown>) => {
    try {
      await fn();
      refreshAll();
    } catch (e) {
      Alert.alert('Action failed', (e as Error).message);
    }
  };
  return (
    <Screen>
      <Banner
        kind="warning"
        title="Mock mode"
        message="These controls stand in for the admin dashboard and server jobs. They do not exist in the real API."
      />
      <Card style={{ gap: t.spacing.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.md }}>
          <View style={{ flex: 1 }}>
            <Text variant="subheading">Simulate offline</Text>
            <Text variant="caption" color="textMuted">
              All API calls fail as if there were no connection.
            </Text>
          </View>
          <Switch
            accessibilityLabel="Simulate offline"
            value={offline}
            onValueChange={setOffline}
            trackColor={{ true: t.colors.primary }}
          />
        </View>
        <Button
          label="Reset mock data"
          variant="danger"
          onPress={() =>
            confirm({
              title: 'Reset all mock data?',
              message:
                'Accounts, trips, bookings and reviews return to the starting data. You will be logged out.',
              confirmLabel: 'Reset',
              destructive: true,
              onConfirm: async () => {
                await resetMockDatabase();
                await signOut();
                purgeUserData();
                qc.clear();
                router.replace('/(tabs)');
              },
            })
          }
        />
      </Card>
      <Text variant="heading">Booking requests</Text>
      {status !== 'authed' ? <Text color="textMuted">Log in to see your requests.</Text> : null}
      {(bookings.data?.items ?? []).map((b) => (
        <Card key={b.id} style={{ gap: t.spacing.sm }}>
          <StatusBadge status={b.status} />
          <Text variant="subheading">{b.service.name}</Text>
          {b.status === 'PENDING' ? (
            <View style={{ gap: t.spacing.sm }}>
              <Button
                label="Admin: confirm"
                onPress={() => void act(() => api.dev.confirm(b.id))}
              />
              <Button
                label="Admin: decline"
                variant="secondary"
                onPress={() => void act(() => api.dev.reject(b.id))}
              />
              <Button
                label="Job: expire request"
                variant="ghost"
                onPress={() => void act(() => api.dev.expire(b.id))}
              />
            </View>
          ) : null}
          {b.status === 'CONFIRMED' ? (
            <Button
              label="Admin: cancel booking"
              variant="secondary"
              onPress={() => void act(() => api.dev.adminCancel(b.id))}
            />
          ) : null}
        </Card>
      ))}
      <Text variant="heading">Reviews waiting for moderation</Text>
      {(pending.data ?? []).length === 0 ? <Text color="textMuted">None.</Text> : null}
      {(pending.data ?? []).map((r) => (
        <Card key={r.id} style={{ gap: t.spacing.sm }}>
          <Text variant="subheading">
            {r.destination}: {r.rating} stars
          </Text>
          {r.comment ? <Text color="textMuted">{r.comment}</Text> : null}
          <Button
            label="Admin: publish review"
            onPress={() => void act(() => api.dev.publishReview(r.id))}
          />
        </Card>
      ))}
    </Screen>
  );
}
