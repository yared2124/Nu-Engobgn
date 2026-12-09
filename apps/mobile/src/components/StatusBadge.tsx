import React from 'react';
import { View } from 'react-native';
import type { BookingStatus } from '@nu/shared';
import { en } from '../i18n/en';
import { useTheme } from '../theme';
import { Text } from './Text';

/**
 * Booking status pill. Meaning is always carried by the text label, never by colour alone (DS-02).
 * PENDING reads "Pending review" and never "Booked" or "Confirmed" (FR-BKG-03).
 */
export function StatusBadge({ status }: { status: BookingStatus }) {
  const t = useTheme();
  const c = t.colors.status[status];
  return (
    <View
      accessible
      accessibilityLabel={`Status: ${en.status[status]}`}
      style={{
        alignSelf: 'flex-start',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: c.bg,
        borderRadius: t.radius.full,
        paddingHorizontal: t.spacing.md,
        paddingVertical: t.spacing.xs + 1,
      }}
    >
      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: c.fg }} />
      <Text variant="label" style={{ color: c.fg }}>
        {en.status[status]}
      </Text>
    </View>
  );
}
