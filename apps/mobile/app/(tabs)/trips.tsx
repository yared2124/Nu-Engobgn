import { useRouter } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import { Banner, Button, Card, Icon, QueryBoundary, Screen, StateView, Text } from '../../src/components';
import { useTrips } from '../../src/features/trips';
import { formatRange } from '../../src/lib/dates';
import { TRIP_STATUS_LABEL } from '../../src/lib/format';
import { useAuth } from '../../src/state/AuthProvider';
import { useTheme } from '../../src/theme';

export default function Trips() {
  const t = useTheme();
  const router = useRouter();
  const { status } = useAuth();
  const q = useTrips();
  if (status !== 'authed') {
    return <Screen><StateView kind="empty" title="Plan your journey" body="Log in to create private trips and organise the places you want to visit." actionLabel="Log in or sign up" onAction={() => router.push({ pathname: '/(auth)/login', params: { returnTo: '/(tabs)/trips' } })} /></Screen>;
  }
  const trips = q.data?.items ?? [];
  return (
    <Screen onRefresh={() => void q.refetch()} refreshing={q.isRefetching}>
      <Banner kind="info" message="Trips are your private itinerary. Adding a place does not book anything." />
      <Button label="Create a trip" onPress={() => router.push('/trips/new')} leading={<Icon name="add" size={22} color="textOnPrimary" />} />
      <QueryBoundary query={q} isEmpty={trips.length === 0} emptyTitle="No trips yet" emptyBody="Create a trip, then add the places you want to visit.">
        <View style={{ gap: t.spacing.md }}>
          {trips.map((trip) => (
            <Card key={trip.id} onPress={() => router.push({ pathname: '/trips/[id]', params: { id: trip.id } })} accessibilityLabel={`${trip.title}, ${formatRange(trip.startDate, trip.endDate)}`} style={{ gap: t.spacing.xs }}>
              <Text variant="subheading">{trip.title}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Icon name="calendar-outline" size={16} color="textMuted" /><Text variant="caption" color="textMuted">{formatRange(trip.startDate, trip.endDate)}</Text></View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text variant="caption" color="textMuted">{trip.itemCount} {trip.itemCount === 1 ? 'place' : 'places'}</Text>
                <Text variant="label" color="primary">{TRIP_STATUS_LABEL[trip.status]}</Text>
              </View>
            </Card>
          ))}
        </View>
      </QueryBoundary>
    </Screen>
  );
}
