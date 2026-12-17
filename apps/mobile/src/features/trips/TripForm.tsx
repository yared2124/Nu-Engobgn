import { createTripSchema } from '@nu/shared';
import React, { useState } from 'react';
import { View } from 'react-native';
import { ApiError, errorMessage } from '../../api/client';
import { Banner, Button, DateField, TextField } from '../../components';
import { todayEat } from '../../lib/dates';
import { useTheme } from '../../theme';

export interface TripFormValues {
  title: string;
  description?: string;
  startDate: string;
  endDate: string;
}

/** Shared by Create and Edit trip. Mirrors the server rules: title required, end date not before start date (FR-TRIP-07). */
export function TripForm({
  initial,
  submitLabel,
  onSubmit,
}: {
  initial?: Partial<TripFormValues>;
  submitLabel: string;
  onSubmit: (v: TripFormValues) => Promise<void>;
}) {
  const t = useTheme();
  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [startDate, setStart] = useState<string | null>(initial?.startDate ?? null);
  const [endDate, setEnd] = useState<string | null>(initial?.endDate ?? null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setFormError(null);
    const parsed = createTripSchema.safeParse({
      title,
      description: description || undefined,
      startDate: startDate ?? '',
      endDate: endDate ?? '',
    });
    if (!parsed.success) {
      const e: Record<string, string> = {};
      for (const i of parsed.error.issues)
        e[String(i.path[0])] ??=
          i.path[0] === 'startDate' || i.path[0] === 'endDate'
            ? i.message.startsWith('Use')
              ? 'Choose a date'
              : i.message
            : i.message;
      return setErrors(e);
    }
    setErrors({});
    setBusy(true);
    try {
      await onSubmit(parsed.data);
    } catch (e) {
      if (e instanceof ApiError) setErrors(e.fieldErrors());
      setFormError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <View style={{ gap: t.spacing.lg }}>
      {formError ? <Banner kind="danger" message={formError} /> : null}
      <TextField
        label="Trip name"
        value={title}
        onChangeText={setTitle}
        error={errors.title}
        maxLength={100}
        placeholder="Northern Ethiopia Journey"
      />
      <TextField
        label="Notes (optional)"
        value={description}
        onChangeText={setDescription}
        error={errors.description}
        multiline
        maxLength={500}
        hint={`${description.length}/500`}
      />
      <DateField
        label="Start date"
        value={startDate}
        onChange={(v) => {
          setStart(v);
          if (v && endDate && endDate < v) setEnd(v);
        }}
        error={errors.startDate}
        min={initial?.startDate ? undefined : todayEat()}
      />
      <DateField
        label="End date"
        value={endDate}
        onChange={setEnd}
        error={errors.endDate}
        min={startDate ?? undefined}
      />
      <Button label={submitLabel} loading={busy} onPress={() => void submit()} />
    </View>
  );
}
