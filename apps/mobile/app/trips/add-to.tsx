import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, View } from 'react-native';
import { errorMessage } from '../../src/api/client';
import { Banner, Button, Card, Icon, QueryBoundary, Screen, Text } from '../../src/components';
import { useTrips } from '../../src/features/trips';
import { formatRange } from '../../src/lib/dates';
import { first } from '../../src/lib/params';
import { useAuth } from '../../src/state/AuthProvider';
import { useTheme } from '../../src/theme';
import { api } from '../../src/api/endpoints';
import { useQueryClient } from '@tanstack/react-query';
import { keys } from '../../src/lib/keys';

/** "Add to trip" picker opened from a destination page. Never creates a booking (FR-TRIP-09). */
export default function AddToTrip() {
  const t = useTheme();
  const router = useRouter();
  const qc = useQueryClient();
  const { status } = useAuth();
  const destinationId = first(useLocalSearchParams<{ destinationId: string }>().destinationId)!;
  const trips = useTrips();
  const [busyId, setBusyId] = useState<string | null>(null);

  if (status !== 'authed')
    return (
      <Screen>
        <Banner
          kind="warning"
          message="Log in to add places to a trip."
          actionLabel="Log in"
          onAction={() => router.replace('/(auth)/login')}
        />
      </Screen>
    );
  const list = trips.data?.items ?? [];

  async function addTo(tripId: string, title: string) {
    setBusyId(tripId);
    try {
      await api.trips.addItem(tripId, { destinationId });
      void qc.invalidateQueries({ queryKey: keys.trips });
      void qc.invalidateQueries({ queryKey: keys.trip(tripId) });
      Alert.alert('Added to your trip', `Saved in "${title}". Nothing has been booked.`, [
        {
          text: 'View trip',
          onPress: () => router.replace({ pathname: '/trips/[id]', params: { id: tripId } }),
        },
        { text: 'Done', onPress: () => router.back() },
      ]);
    } catch (e) {
      Alert.alert('Could not add this place', errorMessage(e));
    } finally {
      setBusyId(null);
    }
  }
  return (
    <Screen>
      <Banner
        kind="info"
        message="This only adds the place to your private plan. It does not book or reserve anything."
      />
      <QueryBoundary
        query={trips}
        isEmpty={list.length === 0}
        emptyTitle="You have no trips yet"
        emptyBody="Create a trip and we will add this place to it."
      >
        <View style={{ gap: t.spacing.md }}>
          {list.map((trip) => (
            <Card
              key={trip.id}
              style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.md }}
            >
              <View style={{ flex: 1 }}>
                <Text variant="subheading">{trip.title}</Text>
                <Text variant="caption" color="textMuted">
                  {formatRange(trip.startDate, trip.endDate)} · {trip.itemCount} places
                </Text>
              </View>
              <Button
                label="Add"
                fullWidth={false}
                loading={busyId === trip.id}
                onPress={() => void addTo(trip.id, trip.title)}
              />
            </Card>
          ))}
        </View>
      </QueryBoundary>
      <Button
        label="Create a new trip"
        variant="secondary"
        leading={<Icon name="add" size={22} color="primary" />}
        onPress={() =>
          router.replace({ pathname: '/trips/new', params: { addDestinationId: destinationId } })
        }
      />
    </Screen>
  );
}
