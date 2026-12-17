import { useRouter } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import {
  Banner,
  Button,
  Card,
  Icon,
  QueryBoundary,
  Screen,
  StateView,
  Text,
} from '../../src/components';
import { useBookings } from '../../src/features/services';
import { useTrips } from '../../src/features/trips';
import { estimateTripBudget, formatBudgetRange } from '../../src/features/tripSummary';
import { formatRange } from '../../src/lib/dates';
import { TRIP_STATUS_LABEL } from '../../src/lib/format';
import { useAuth } from '../../src/state/AuthProvider';
import { useTheme } from '../../src/theme';

export default function Trips() {
  const t = useTheme();
  const router = useRouter();
  const { status } = useAuth();
  const q = useTrips();
  const bookingsQuery = useBookings();
  const allBookings = bookingsQuery.data?.items ?? [];
  if (status !== 'authed') {
    return (
      <Screen mintWash tabBarSpace>
        <StateView
          kind="empty"
          title="Plan your journey"
          body="Log in to create private trips and organise the places you want to visit."
          actionLabel="Log in or sign up"
          onAction={() =>
            router.push({ pathname: '/(auth)/login', params: { returnTo: '/(tabs)/trips' } })
          }
        />
      </Screen>
    );
  }
  const trips = q.data?.items ?? [];
  return (
    <Screen mintWash tabBarSpace onRefresh={() => void q.refetch()} refreshing={q.isRefetching}>
      <Banner
        kind="info"
        message="Trips are your private itinerary. Adding a place does not book anything."
      />
      <Button
        label="Create a trip"
        onPress={() => router.push('/trips/new')}
        leading={<Icon name="add-circle-outline" size={22} color="textOnPrimary" />}
      />
      <QueryBoundary
        query={q}
        isEmpty={trips.length === 0}
        emptyTitle="No trips yet"
        emptyBody="Create a trip, then add the places you want to visit."
      >
        <View style={{ gap: t.spacing.md }}>
          {trips.map((trip) => {
            const budget = estimateTripBudget(trip, allBookings);
            return (
              <Card
                key={trip.id}
                onPress={() => router.push({ pathname: '/trips/[id]', params: { id: trip.id } })}
                accessibilityLabel={`${trip.title}, ${formatRange(trip.startDate, trip.endDate)}`}
                style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.md }}
              >
                <View
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: t.radius.md,
                    backgroundColor: t.colors.primarySoft,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Icon name="map-outline" size={22} color="primary" />
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                    }}
                  >
                    <Text variant="subheading" numberOfLines={1} style={{ flex: 1 }}>
                      {trip.title}
                    </Text>
                    <View
                      style={{
                        backgroundColor: t.colors.primarySoft,
                        paddingHorizontal: 10,
                        paddingVertical: 3,
                        borderRadius: t.radius.full,
                      }}
                    >
                      <Text
                        variant="caption"
                        style={{ color: t.colors.primaryOnSoft, fontSize: 11, lineHeight: 15 }}
                      >
                        {TRIP_STATUS_LABEL[trip.status]}
                      </Text>
                    </View>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Icon name="calendar-outline" size={14} color="textMuted" />
                    <Text variant="caption" color="textMuted">
                      {formatRange(trip.startDate, trip.endDate)}
                    </Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Icon name="location-outline" size={14} color="primary" />
                    <Text variant="caption" color="textMuted">
                      {trip.itemCount} {trip.itemCount === 1 ? 'place' : 'places'}
                    </Text>
                  </View>
                  {budget.minEtb > 0 ? (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Icon name="wallet-outline" size={14} color="primary" />
                      <Text variant="caption" color="primary">
                        Est. {formatBudgetRange(budget.minEtb, budget.maxEtb)}
                      </Text>
                    </View>
                  ) : null}
                </View>
                <Icon name="chevron-forward" size={18} color="textMuted" />
              </Card>
            );
          })}
        </View>
      </QueryBoundary>
    </Screen>
  );
}
