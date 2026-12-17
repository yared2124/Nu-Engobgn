import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ApiError, errorMessage } from '../../src/api/client';
import {
  Banner,
  Button,
  DateField,
  QueryBoundary,
  Screen,
  Text,
  TextField,
} from '../../src/components';
import { useRemoveTripItem, useTrip, useUpdateTripItem } from '../../src/features/trips';
import { confirm } from '../../src/lib/alert';
import { first } from '../../src/lib/params';

export default function TripItemScreen() {
  const router = useRouter();
  const p = useLocalSearchParams<{ tripId: string; itemId: string }>();
  const tripId = first(p.tripId)!;
  const itemId = first(p.itemId)!;
  const q = useTrip(tripId);
  const update = useUpdateTripItem(tripId);
  const remove = useRemoveTripItem(tripId);
  const item = q.data?.items.find((i) => i.id === itemId);
  const [visitDate, setVisit] = useState<string | null>(null);
  const [startTime, setStartT] = useState<string | null>(null);
  const [endTime, setEndT] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (item) {
      setVisit(item.visitDate);
      setStartT(item.startTime);
      setEndT(item.endTime);
      setNotes(item.notes ?? '');
    }
  }, [item?.id]);

  async function save() {
    setFormError(null);
    if (startTime && endTime && startTime >= endTime)
      return setErrors({ endTime: 'End time must be after start time' });
    setErrors({});
    try {
      await update.mutateAsync({
        itemId,
        visitDate,
        startTime,
        endTime,
        notes: notes.trim() || null,
      });
      router.back();
    } catch (e) {
      if (e instanceof ApiError) setErrors(e.fieldErrors());
      setFormError(errorMessage(e));
    }
  }
  return (
    <Screen>
      <QueryBoundary query={q} isEmpty={!!q.data && !item} emptyTitle="This place was removed">
        {q.data && item ? (
          <>
            <Text variant="heading">{item.destination.name}</Text>
            {formError ? <Banner kind="danger" message={formError} /> : null}
            <DateField
              label="Visit date (optional)"
              value={visitDate}
              onChange={setVisit}
              min={q.data.startDate}
              max={q.data.endDate}
              error={errors.visitDate}
              clearable
              placeholder="Not scheduled yet"
            />
            <DateField
              label="Start time (optional)"
              mode="time"
              value={startTime}
              onChange={setStartT}
              clearable
            />
            <DateField
              label="End time (optional)"
              mode="time"
              value={endTime}
              onChange={setEndT}
              error={errors.endTime}
              clearable
            />
            <TextField
              label="Notes (optional)"
              value={notes}
              onChangeText={setNotes}
              multiline
              maxLength={500}
              hint={`${notes.length}/500`}
            />
            <Button label="Save" loading={update.isPending} onPress={() => void save()} />
            <Button
              label="Remove from trip"
              variant="danger"
              onPress={() =>
                confirm({
                  title: 'Remove this place?',
                  confirmLabel: 'Remove',
                  destructive: true,
                  onConfirm: () => remove.mutate(itemId, { onSuccess: () => router.back() }),
                })
              }
            />
          </>
        ) : null}
      </QueryBoundary>
    </Screen>
  );
}
