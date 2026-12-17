import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { Banner, QueryBoundary, Screen } from '../../../src/components';
import { useTrip, useUpdateTrip } from '../../../src/features/trips';
import { TripForm } from '../../../src/features/trips/TripForm';
import { first } from '../../../src/lib/params';

export default function EditTrip() {
  const router = useRouter();
  const id = first(useLocalSearchParams<{ id: string }>().id)!;
  const q = useTrip(id);
  const update = useUpdateTrip(id);
  return (
    <Screen>
      <QueryBoundary query={q}>
        {q.data ? (
          <>
            <Banner
              kind="info"
              message="If you shorten the trip, places outside the new dates are kept and flagged so you can move them."
            />
            <TripForm
              initial={{
                title: q.data.title,
                description: q.data.description ?? '',
                startDate: q.data.startDate,
                endDate: q.data.endDate,
              }}
              submitLabel="Save changes"
              onSubmit={async (v) => {
                await update.mutateAsync(v);
                router.back();
              }}
            />
          </>
        ) : null}
      </QueryBoundary>
    </Screen>
  );
}
