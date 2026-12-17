import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';
import { Card, QueryBoundary, Screen, Segmented, StatusBadge, Text } from '../../src/components';
import { useBookings } from '../../src/features/services';
import { formatRange } from '../../src/lib/dates';
import { SERVICE_TYPE_LABEL } from '../../src/lib/format';
import { useAuth } from '../../src/state/AuthProvider';
import { useTheme } from '../../src/theme';

export default function Bookings() {
  const t = useTheme();
  const router = useRouter();
  const { status } = useAuth();
  const q = useBookings();
  const [tab, setTab] = useState<'active' | 'past'>('active');
  if (status !== 'authed')
    return (
      <Screen>
        <QueryBoundary
          query={{
            isPending: false,
            isError: false,
            error: null,
            data: undefined,
            refetch: () => {},
          }}
          isEmpty
          emptyTitle="Log in to see your bookings"
          emptyAction={{ label: 'Log in', onPress: () => router.replace('/(auth)/login') }}
        >
          <View />
        </QueryBoundary>
      </Screen>
    );
  const all = q.data?.items ?? [];
  const list = all.filter((b) =>
    tab === 'active'
      ? b.status === 'PENDING' || b.status === 'CONFIRMED'
      : b.status !== 'PENDING' && b.status !== 'CONFIRMED',
  );
  return (
    <Screen onRefresh={() => void q.refetch()} refreshing={q.isRefetching}>
      <Segmented
        value={tab}
        onChange={setTab}
        options={[
          { value: 'active', label: 'Active' },
          { value: 'past', label: 'Past' },
        ]}
      />
      <QueryBoundary
        query={q}
        isEmpty={list.length === 0}
        emptyTitle={tab === 'active' ? 'No active requests' : 'No past bookings'}
        emptyBody={
          tab === 'active'
            ? 'Browse hotels, guides and tours to send a request.'
            : 'Completed, declined and cancelled requests appear here.'
        }
        emptyAction={
          tab === 'active'
            ? { label: 'Browse services', onPress: () => router.push('/services') }
            : undefined
        }
      >
        <View style={{ gap: t.spacing.md }}>
          {list.map((b) => (
            <Card
              key={b.id}
              onPress={() => router.push({ pathname: '/bookings/[id]', params: { id: b.id } })}
              accessibilityLabel={`${b.service.name}, ${b.status}`}
              style={{ gap: 6 }}
            >
              <StatusBadge status={b.status} />
              <Text variant="subheading">{b.service.name}</Text>
              <Text variant="caption" color="textMuted">
                {SERVICE_TYPE_LABEL[b.service.type]} · {b.service.providerName}
              </Text>
              <Text variant="caption" color="textMuted">
                {formatRange(b.startDate, b.endDate)} · {b.guestCount}{' '}
                {b.guestCount === 1 ? 'guest' : 'guests'}
              </Text>
            </Card>
          ))}
        </View>
      </QueryBoundary>
    </Screen>
  );
}
