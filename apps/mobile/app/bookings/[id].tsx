import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { Alert, View } from 'react-native';
import { errorMessage } from '../../src/api/client';
import {
  Banner,
  Button,
  Card,
  Icon,
  InfoRow,
  QueryBoundary,
  Screen,
  StatusBadge,
  Text,
} from '../../src/components';
import { useBooking, useCancelBooking } from '../../src/features/services';
import { confirm } from '../../src/lib/alert';
import { formatDateTime, formatRange } from '../../src/lib/dates';
import { SERVICE_TYPE_LABEL, formatPriceRange } from '../../src/lib/format';
import { first } from '../../src/lib/params';
import { useTheme } from '../../src/theme';
import type { BookingDto } from '../../src/types/api';
import { en } from '../../src/i18n/en';

const STATUS_BANNER: Record<
  BookingDto['status'],
  { kind: 'info' | 'success' | 'danger' | 'warning' | 'offline'; title: string; message: string }
> = {
  PENDING: { kind: 'warning', title: 'Pending review', message: en.booking.pendingNote },
  CONFIRMED: {
    kind: 'success',
    title: 'Confirmed',
    message:
      'Our team confirmed availability. Follow the instructions below and contact the provider for payment arrangements.',
  },
  REJECTED: {
    kind: 'danger',
    title: 'Declined',
    message:
      'We could not confirm this request. You can send a new request for different dates or another service.',
  },
  CANCELLED: { kind: 'offline', title: 'Cancelled', message: 'This request was cancelled.' },
  EXPIRED: {
    kind: 'offline',
    title: 'Expired',
    message: 'No decision was made in time. You can send a new request.',
  },
  COMPLETED: {
    kind: 'info',
    title: 'Completed',
    message: 'This booking is complete. We hope you enjoyed it.',
  },
};

export default function BookingDetail() {
  const t = useTheme();
  const id = first(useLocalSearchParams<{ id: string }>().id)!;
  const q = useBooking(id);
  const cancel = useCancelBooking();
  const b = q.data;
  const banner = b ? STATUS_BANNER[b.status] : null;
  return (
    <Screen onRefresh={() => void q.refetch()} refreshing={q.isRefetching && !q.isPending}>
      <QueryBoundary query={q}>
        {b && banner ? (
          <>
            <View style={{ gap: t.spacing.sm }}>
              <StatusBadge status={b.status} />
              <Text variant="title" accessibilityRole="header">
                {b.service.name}
              </Text>
              <Text color="textMuted">
                {SERVICE_TYPE_LABEL[b.service.type]} · {b.service.providerName}
              </Text>
            </View>
            <Banner kind={banner.kind} title={banner.title} message={banner.message} />
            {b.adminNote ? (
              <Card style={{ gap: 4, borderColor: t.colors.primary }}>
                <Text variant="label" color="primary">
                  Message from our team
                </Text>
                <Text>{b.adminNote}</Text>
              </Card>
            ) : null}
            <Card style={{ gap: t.spacing.lg }}>
              <InfoRow
                icon="calendar-outline"
                label="Dates"
                value={formatRange(b.startDate, b.endDate)}
              />
              <InfoRow icon="people-outline" label="Guests" value={String(b.guestCount)} />
              <InfoRow
                icon="person-outline"
                label="Contact"
                value={`${b.contactName}, ${b.contactPhone}`}
              />
              <InfoRow
                icon="cash-outline"
                label="Indicative price"
                value={formatPriceRange(b.service.priceFromEtb, b.service.priceToEtb)}
              />
              <InfoRow icon="chatbubble-outline" label="Your note" value={b.userNote} />
              <InfoRow
                icon="finger-print-outline"
                label="Request ID"
                value={b.id.slice(0, 8).toUpperCase()}
              />
            </Card>
            <Card style={{ gap: t.spacing.md }}>
              <Text variant="heading" accessibilityRole="header">
                Status history
              </Text>
              {b.history.map((h, i) => (
                <View
                  key={i}
                  style={{ flexDirection: 'row', gap: t.spacing.md, alignItems: 'flex-start' }}
                >
                  <Icon
                    name={i === b.history.length - 1 ? 'radio-button-on' : 'checkmark-circle'}
                    size={20}
                    color="primary"
                  />
                  <View style={{ flex: 1 }}>
                    <Text variant="label">{en.status[h.status]}</Text>
                    <Text variant="caption" color="textMuted">
                      {formatDateTime(h.at)}
                    </Text>
                    {h.reason ? <Text variant="caption">{h.reason}</Text> : null}
                  </View>
                </View>
              ))}
              {b.status === 'PENDING' ? (
                <Text variant="caption" color="textMuted">
                  If there is no decision by {formatDateTime(b.expiresAt)}, the request expires.
                </Text>
              ) : null}
            </Card>
            {b.status === 'PENDING' ? (
              <Button
                label="Cancel request"
                variant="danger"
                loading={cancel.isPending}
                onPress={() =>
                  confirm({
                    title: 'Cancel this request?',
                    message: 'You can send a new one later.',
                    confirmLabel: 'Cancel request',
                    destructive: true,
                    onConfirm: () =>
                      cancel.mutate(id, {
                        onError: (e) => Alert.alert('Could not cancel', errorMessage(e)),
                      }),
                  })
                }
              />
            ) : null}
            {b.status === 'CONFIRMED' ? (
              <Text variant="caption" color="textMuted">
                Need to cancel a confirmed booking? Contact the provider or our support team.
              </Text>
            ) : null}
          </>
        ) : null}
      </QueryBoundary>
    </Screen>
  );
}
