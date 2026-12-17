import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Alert, Pressable, Share, View } from 'react-native';
import { errorMessage } from '../../../src/api/client';
import {
  Banner,
  Button,
  Card,
  Chip,
  Icon,
  QueryBoundary,
  Screen,
  Segmented,
  StatusBadge,
  Text,
} from '../../../src/components';
import { useBookings } from '../../../src/features/services';
import {
  useDeleteTrip,
  useRemoveTripItem,
  useReorderTrip,
  useTrip,
  useUpdateTrip,
} from '../../../src/features/trips';
import {
  estimateTripBudget,
  formatBudgetRange,
  formatShareableItinerary,
} from '../../../src/features/tripSummary';
import { confirm } from '../../../src/lib/alert';
import { daysBetween, formatDate, formatRange } from '../../../src/lib/dates';
import { TRIP_STATUS_LABEL } from '../../../src/lib/format';
import { first } from '../../../src/lib/params';
import { useTheme } from '../../../src/theme';
import type { TripItemDto } from '../../../src/types/api';

const STATUSES = ['PLANNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'] as const;

export default function TripDetailScreen() {
  const t = useTheme();
  const router = useRouter();
  const id = first(useLocalSearchParams<{ id: string }>().id)!;
  const q = useTrip(id);
  const bookingsQuery = useBookings();
  const update = useUpdateTrip(id);
  const remove = useDeleteTrip();
  const removeItem = useRemoveTripItem(id);
  const reorder = useReorderTrip(id);
  const [mode, setMode] = useState<'day' | 'order'>('day');
  const trip = q.data;
  const allBookings = bookingsQuery.data?.items ?? [];
  const budget = trip ? estimateTripBudget(trip, allBookings) : null;
  const firstRegion = trip?.items[0]?.destination.region;

  async function handleShare() {
    if (!trip) return;
    try {
      await Share.share({
        title: trip.title,
        message: formatShareableItinerary(trip, allBookings),
      });
    } catch (e) {
      Alert.alert('Could not share itinerary', errorMessage(e));
    }
  }

  const groups = useMemo(() => {
    const map = new Map<string, TripItemDto[]>();
    for (const it of [...(trip?.items ?? [])].sort(
      (a, b) =>
        (a.visitDate ?? '9999').localeCompare(b.visitDate ?? '9999') ||
        (a.startTime ?? '').localeCompare(b.startTime ?? '') ||
        a.displayOrder - b.displayOrder,
    )) {
      const k = it.visitDate ?? 'none';
      map.set(k, [...(map.get(k) ?? []), it]);
    }
    return [...map.entries()];
  }, [trip]);

  const move = (itemId: string, dir: -1 | 1) => {
    const ids = [...(trip?.items ?? [])]
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .map((i) => i.id);
    const i = ids.indexOf(itemId);
    const j = i + dir;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j]!, ids[i]!];
    reorder.mutate(ids, { onError: (e) => Alert.alert('Could not reorder', errorMessage(e)) });
  };

  const renderItem = (it: TripItemDto, withOrder: boolean) => (
    <Card key={it.id} style={{ gap: t.spacing.sm }}>
      <View style={{ flexDirection: 'row', gap: t.spacing.md, alignItems: 'flex-start' }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Open ${it.destination.name}`}
          disabled={!it.destination.available}
          onPress={() =>
            router.push({ pathname: '/destination/[id]', params: { id: it.destination.id } })
          }
          style={{ flex: 1, gap: 2 }}
        >
          <Text variant="subheading">{it.destination.name}</Text>
          <Text variant="caption" color="textMuted">
            {[it.destination.city, it.destination.region].filter(Boolean).join(', ')}
          </Text>
          {it.startTime || it.endTime ? (
            <Text variant="caption" color="textMuted">
              {[it.startTime, it.endTime].filter(Boolean).join(' – ')}
            </Text>
          ) : null}
          {it.notes ? <Text variant="caption">{it.notes}</Text> : null}
        </Pressable>
        <View style={{ flexDirection: 'row' }}>
          {withOrder ? (
            <>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Move up"
                onPress={() => move(it.id, -1)}
                style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
              >
                <Icon name="arrow-up" size={20} color="primary" />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Move down"
                onPress={() => move(it.id, 1)}
                style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
              >
                <Icon name="arrow-down" size={20} color="primary" />
              </Pressable>
            </>
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Edit ${it.destination.name}`}
            onPress={() =>
              router.push({ pathname: '/trips/item', params: { tripId: id, itemId: it.id } })
            }
            style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
          >
            <Icon name="create-outline" size={20} color="primary" />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Remove ${it.destination.name}`}
            onPress={() =>
              confirm({
                title: 'Remove this place?',
                message: it.destination.name,
                confirmLabel: 'Remove',
                destructive: true,
                onConfirm: () => removeItem.mutate(it.id),
              })
            }
            style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
          >
            <Icon name="trash-outline" size={20} color="dangerText" />
          </Pressable>
        </View>
      </View>
      {!it.destination.available ? (
        <Banner
          kind="warning"
          message="No longer available. It is kept in your plan, but you cannot open it."
        />
      ) : null}
      {it.outOfRange ? (
        <Banner
          kind="warning"
          message={`Visit date ${formatDate(it.visitDate)} is outside your trip dates. Edit the date or the trip.`}
        />
      ) : null}
    </Card>
  );

  return (
    <Screen onRefresh={() => void q.refetch()} refreshing={q.isRefetching}>
      <Stack.Screen options={{ title: trip?.title ?? 'Trip' }} />
      <QueryBoundary query={q}>
        {trip ? (
          <>
            <View style={{ gap: 6 }}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  gap: t.spacing.md,
                }}
              >
                <Text variant="title" accessibilityRole="header" style={{ flex: 1 }}>
                  {trip.title}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Share itinerary"
                  onPress={() => void handleShare()}
                  style={({ pressed }) => ({
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    borderRadius: t.radius.full,
                    backgroundColor: t.colors.primarySoft,
                    transform: [{ scale: pressed ? 0.96 : 1 }],
                  })}
                >
                  <Icon name="share-social-outline" size={16} color="primary" />
                  <Text variant="label" style={{ color: t.colors.primaryOnSoft }}>
                    Share
                  </Text>
                </Pressable>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Icon name="calendar-outline" size={16} color="textMuted" />
                <Text color="textMuted">
                  {formatRange(trip.startDate, trip.endDate)} ·{' '}
                  {daysBetween(trip.startDate, trip.endDate) + 1} days
                </Text>
              </View>
              {trip.description ? <Text>{trip.description}</Text> : null}
            </View>
            <Banner
              kind="info"
              message="Private itinerary. Adding a place does not book anything or check availability."
            />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.sm }}>
              {STATUSES.map((s) => (
                <Chip
                  key={s}
                  label={TRIP_STATUS_LABEL[s]}
                  selected={trip.status === s}
                  onPress={() =>
                    trip.status !== s &&
                    update.mutate(
                      { status: s },
                      { onError: (e) => Alert.alert('Could not update', errorMessage(e)) },
                    )
                  }
                />
              ))}
            </View>
            {budget ? (
              <Card style={{ gap: t.spacing.md }}>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: t.spacing.sm,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Icon name="wallet-outline" size={20} color="primary" />
                    <Text variant="heading">Estimated budget</Text>
                  </View>
                  <View
                    style={{
                      backgroundColor: t.colors.primarySoft,
                      paddingHorizontal: 10,
                      paddingVertical: 4,
                      borderRadius: t.radius.full,
                    }}
                  >
                    <Text variant="caption" style={{ color: t.colors.primaryOnSoft }}>
                      {budget.activeBookings.length > 0
                        ? `${budget.activeBookings.length} linked`
                        : 'ETB'}
                    </Text>
                  </View>
                </View>
                {budget.minEtb > 0 ? (
                  <>
                    <View style={{ gap: 2 }}>
                      <Text variant="title" color="primary">
                        {formatBudgetRange(budget.minEtb, budget.maxEtb)}
                      </Text>
                      <Text variant="caption" color="textMuted">
                        ~{formatBudgetRange(budget.perDayMinEtb, budget.perDayMaxEtb)} / day across{' '}
                        {budget.tripDays} {budget.tripDays === 1 ? 'day' : 'days'} (indicative)
                      </Text>
                    </View>
                    <View style={{ gap: t.spacing.sm }}>
                      {budget.lines.map((line) => (
                        <Pressable
                          key={line.bookingId}
                          accessibilityRole="button"
                          accessibilityLabel={`Open ${line.serviceName}`}
                          onPress={() =>
                            router.push({
                              pathname: '/bookings/[id]',
                              params: { id: line.bookingId },
                            })
                          }
                          style={({ pressed }) => ({
                            paddingTop: t.spacing.sm,
                            borderTopWidth: 1,
                            borderTopColor: t.colors.border,
                            gap: 6,
                            opacity: pressed ? 0.75 : 1,
                          })}
                        >
                          <View
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: t.spacing.sm,
                            }}
                          >
                            <Text variant="label" numberOfLines={1} style={{ flex: 1 }}>
                              {line.serviceName}
                            </Text>
                            <Text variant="label" color="primary">
                              {formatBudgetRange(line.minEtb, line.maxEtb)}
                            </Text>
                          </View>
                          <View
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: t.spacing.sm,
                            }}
                          >
                            <StatusBadge status={line.status} />
                            {line.unitLabel ? (
                              <Text variant="caption" color="textMuted">
                                {line.unitLabel}
                              </Text>
                            ) : null}
                          </View>
                        </Pressable>
                      ))}
                    </View>
                    {budget.unpricedCount > 0 ? (
                      <Text variant="caption" color="textMuted">
                        {budget.unpricedCount} linked{' '}
                        {budget.unpricedCount === 1 ? 'service is' : 'services are'} awaiting a
                        provider quote.
                      </Text>
                    ) : null}
                  </>
                ) : (
                  <>
                    <Text variant="caption" color="textMuted">
                      No services linked to this trip yet. Request a hotel, guide, or tour and link
                      it to this trip to auto-calculate your ETB budget.
                    </Text>
                    <Button
                      label="Browse services"
                      variant="secondary"
                      leading={<Icon name="briefcase-outline" size={18} color="primary" />}
                      onPress={() =>
                        router.push(
                          firstRegion
                            ? { pathname: '/services', params: { region: firstRegion } }
                            : '/services',
                        )
                      }
                    />
                  </>
                )}
              </Card>
            ) : null}
            <Button
              label="Add a place"
              onPress={() =>
                router.push({ pathname: '/trips/add-destination', params: { tripId: id } })
              }
              leading={<Icon name="add" size={22} color="textOnPrimary" />}
            />
            {trip.items.length > 0 ? (
              <Segmented
                value={mode}
                onChange={setMode}
                options={[
                  { value: 'day', label: 'By day' },
                  { value: 'order', label: 'My order' },
                ]}
              />
            ) : null}
            {trip.items.length === 0 ? (
              <Card style={{ alignItems: 'center', gap: t.spacing.sm }}>
                <Text variant="subheading">No places yet</Text>
                <Text color="textMuted" style={{ textAlign: 'center' }}>
                  Add destinations to build your itinerary.
                </Text>
              </Card>
            ) : mode === 'order' ? (
              <View style={{ gap: t.spacing.md }}>
                {[...trip.items]
                  .sort((a, b) => a.displayOrder - b.displayOrder)
                  .map((it) => renderItem(it, true))}
              </View>
            ) : (
              groups.map(([date, items]) => (
                <View key={date} style={{ gap: t.spacing.sm }}>
                  <Text variant="label" color="primary" accessibilityRole="header">
                    {date === 'none'
                      ? 'Not scheduled yet'
                      : `Day ${daysBetween(trip.startDate, date) + 1} · ${formatDate(date)}`}
                  </Text>
                  {items.map((it) => renderItem(it, false))}
                </View>
              ))
            )}
            <Button
              label="Edit trip"
              variant="secondary"
              onPress={() => router.push({ pathname: '/trips/[id]/edit', params: { id } })}
            />
            <Button
              label="Delete trip"
              variant="danger"
              onPress={() =>
                confirm({
                  title: 'Delete this trip?',
                  message:
                    'This removes the trip and its places. Bookings you requested are not affected.',
                  confirmLabel: 'Delete',
                  destructive: true,
                  onConfirm: () =>
                    remove.mutate(id, {
                      onSuccess: () => router.replace('/(tabs)/trips'),
                      onError: (e) => Alert.alert('Could not delete', errorMessage(e)),
                    }),
                })
              }
            />
          </>
        ) : null}
      </QueryBoundary>
    </Screen>
  );
}
