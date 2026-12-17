import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { api } from '../../src/api/endpoints';
import { Banner, Screen } from '../../src/components';
import { useCreateTrip } from '../../src/features/trips';
import { TripForm } from '../../src/features/trips/TripForm';
import { first } from '../../src/lib/params';
import { useAuth } from '../../src/state/AuthProvider';

export default function NewTrip() {
  const router = useRouter();
  const { status } = useAuth();
  const addDestinationId = first(
    useLocalSearchParams<{ addDestinationId?: string }>().addDestinationId,
  );
  const create = useCreateTrip();
  if (status !== 'authed')
    return (
      <Screen>
        <Banner
          kind="warning"
          message="Log in to create a trip."
          actionLabel="Log in"
          onAction={() => router.replace('/(auth)/login')}
        />
      </Screen>
    );
  return (
    <Screen>
      <Banner
        kind="info"
        message="Trips are private. Adding a place does not reserve or book anything."
      />
      <TripForm
        submitLabel="Create trip"
        onSubmit={async (v) => {
          const trip = await create.mutateAsync(v);
          if (addDestinationId)
            await api.trips.addItem(trip.id, { destinationId: addDestinationId }).catch(() => {});
          router.replace({ pathname: '/trips/[id]', params: { id: trip.id } });
        }}
      />
    </Screen>
  );
}
