import { createBookingSchema } from '@nu/shared';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useRef, useState } from 'react';
import { Alert, View } from 'react-native';
import { ApiError, errorMessage } from '../../src/api/client';
import {
  Banner,
  Button,
  Card,
  Chip,
  DateField,
  QueryBoundary,
  Screen,
  Stepper,
  Text,
  TextField,
} from '../../src/components';
import { useCreateBooking, useService } from '../../src/features/services';
import { enablePushNotifications } from '../../src/features/notifications';
import { useTrips } from '../../src/features/trips';
import { addDays, addMonths, todayEat } from '../../src/lib/dates';
import { formatPriceRange } from '../../src/lib/format';
import { first } from '../../src/lib/params';
import { uuid } from '../../src/lib/uuid';
import { useAuth } from '../../src/state/AuthProvider';
import { useTheme } from '../../src/theme';
import { LIMITS } from '@nu/shared';

export default function NewBooking() {
  const t = useTheme();
  const router = useRouter();
  const { user, status } = useAuth();
  const serviceId = first(useLocalSearchParams<{ serviceId: string }>().serviceId)!;
  const service = useService(serviceId);
  const trips = useTrips();
  const idempotencyKey = useRef(uuid()).current; // one key per form: a double tap or retry sends the same request
  const create = useCreateBooking(idempotencyKey);
  const [startDate, setStart] = useState<string | null>(null);
  const [endDate, setEnd] = useState<string | null>(null);
  const [guestCount, setGuests] = useState(1);
  const [contactName, setName] = useState(user?.name ?? '');
  const [contactPhone, setPhone] = useState(user?.phone ?? '+251');
  const [userNote, setNote] = useState('');
  const [tripId, setTripId] = useState<string | undefined>();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const s = service.data;
  const today = todayEat();

  if (status !== 'authed')
    return (
      <Screen>
        <Banner
          kind="warning"
          message="Log in to send a booking request."
          actionLabel="Log in"
          onAction={() => router.replace('/(auth)/login')}
        />
      </Screen>
    );
  if (user && !user.emailVerified)
    return (
      <Screen>
        <Banner
          kind="warning"
          title="Verify your email first"
          message="We need a verified email to contact you about your request."
          actionLabel="Verify now"
          onAction={() =>
            router.replace({
              pathname: '/(auth)/verify-email',
              params: { returnTo: `/bookings/new?serviceId=${serviceId}` },
            })
          }
        />
      </Screen>
    );

  const needsEnd = s?.type === 'HOTEL';
  const endLabel = s?.type === 'HOTEL' ? 'Check-out date' : 'End date (optional)';

  async function submit() {
    if (!s) return;
    setFormError(null);
    const input = {
      serviceId,
      startDate: startDate ?? '',
      endDate: endDate ?? undefined,
      guestCount,
      contactName,
      contactPhone,
      userNote: userNote || undefined,
      tripId,
    };
    const parsed = createBookingSchema.safeParse(input);
    const e: Record<string, string> = {};
    if (!parsed.success)
      for (const i of parsed.error.issues)
        e[String(i.path[0])] ??=
          i.path[0] === 'startDate'
            ? 'Choose a start date'
            : i.path[0] === 'contactPhone'
              ? 'Use an Ethiopian number like +251911234567'
              : i.message;
    if (needsEnd && !endDate) e.endDate = 'Choose a check-out date';
    if (guestCount > s.maxGuests) e.guestCount = `Up to ${s.maxGuests} guests`;
    if (Object.keys(e).length || !parsed.success) return setErrors(e);
    setErrors({});
    try {
      const booking = await create.mutateAsync(parsed.data);
      // Contextual permission request (FR-NOT-03): asked right after the user sees why updates matter.
      Alert.alert(
        'Request sent',
        'We will review it and notify you. Nothing is reserved until it is confirmed.\n\nTurn on notifications to hear about the decision?',
        [
          {
            text: 'Not now',
            style: 'cancel',
            onPress: () =>
              router.replace({ pathname: '/bookings/[id]', params: { id: booking.id } }),
          },
          {
            text: 'Turn on',
            onPress: () => {
              void enablePushNotifications().finally(() =>
                router.replace({ pathname: '/bookings/[id]', params: { id: booking.id } }),
              );
            },
          },
        ],
      );
    } catch (err) {
      if (err instanceof ApiError) setErrors(err.fieldErrors());
      setFormError(errorMessage(err));
    }
  }

  return (
    <Screen
      footer={
        s ? (
          <Button
            label="Send booking request"
            loading={create.isPending}
            onPress={() => void submit()}
          />
        ) : undefined
      }
    >
      <Stack.Screen options={{ title: s?.name ?? 'Booking request' }} />
      <QueryBoundary query={service}>
        {s ? (
          <>
            <Card style={{ gap: 2 }}>
              <Text variant="subheading">{s.name}</Text>
              <Text variant="caption" color="textMuted">
                {s.provider.name} · {formatPriceRange(s.priceFromEtb, s.priceToEtb)}
              </Text>
            </Card>
            <Banner
              kind="info"
              title="How it works"
              message="Send a request. Our team checks availability and confirms or declines it. You will see the status here and get a notification. No payment is taken in the app."
            />
            {formError ? <Banner kind="danger" message={formError} /> : null}
            <DateField
              label={s.type === 'HOTEL' ? 'Check-in date' : 'Start date'}
              value={startDate}
              onChange={(v) => {
                setStart(v);
                if (v && endDate && endDate <= v && needsEnd) setEnd(null);
              }}
              min={today}
              max={addMonths(today, LIMITS.BOOKING_LEAD_MONTHS_MAX)}
              error={errors.startDate}
            />
            {s.type !== 'TOUR_PACKAGE' ? (
              <DateField
                label={endLabel}
                value={endDate}
                onChange={setEnd}
                min={startDate ? (needsEnd ? addDays(startDate, 1) : startDate) : today}
                error={errors.endDate}
                clearable={!needsEnd}
              />
            ) : (
              <Text variant="caption" color="textMuted">
                The package runs for{' '}
                {s.details.kind === 'TOUR_PACKAGE' ? s.details.durationDays : ''} days from your
                start date.
              </Text>
            )}
            <Stepper
              label="Guests"
              value={guestCount}
              min={1}
              max={s.maxGuests}
              onChange={setGuests}
              error={errors.guestCount}
            />
            <TextField
              label="Contact name"
              value={contactName}
              onChangeText={setName}
              error={errors.contactName}
              autoComplete="name"
            />
            <TextField
              label="Contact phone"
              value={contactPhone}
              onChangeText={setPhone}
              error={errors.contactPhone}
              keyboardType="phone-pad"
              autoComplete="tel"
              hint="Shared with the provider only when we process your request."
            />
            <TextField
              label="Note for the team (optional)"
              value={userNote}
              onChangeText={setNote}
              multiline
              maxLength={500}
              hint={`${userNote.length}/500`}
              error={errors.userNote}
            />
            {(trips.data?.items ?? []).length > 0 ? (
              <View style={{ gap: t.spacing.sm }}>
                <Text variant="label">Link to a trip (optional)</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.sm }}>
                  <Chip label="None" selected={!tripId} onPress={() => setTripId(undefined)} />
                  {trips.data!.items.map((tr) => (
                    <Chip
                      key={tr.id}
                      label={tr.title}
                      selected={tripId === tr.id}
                      onPress={() => setTripId(tr.id)}
                    />
                  ))}
                </View>
                <Text variant="caption" color="textMuted">
                  Linking is only a convenience. It does not change your trip or your request.
                </Text>
              </View>
            ) : null}
          </>
        ) : null}
      </QueryBoundary>
    </Screen>
  );
}
