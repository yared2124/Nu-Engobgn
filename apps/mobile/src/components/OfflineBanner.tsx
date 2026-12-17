import React from 'react';
import { View } from 'react-native';
import { useIsOnline } from '../state/NetworkProvider';
import { useTheme } from '../theme';
import { Icon } from './Icon';
import { Text } from './Text';

/** Shown at the top of every Screen while offline (FR-OFF-02, FR-OFF-03). */
export function OfflineBanner() {
  const online = useIsOnline();
  const t = useTheme();
  if (online) return null;
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        padding: t.spacing.sm,
        paddingHorizontal: t.spacing.lg,
        backgroundColor: t.colors.status.CANCELLED.bg,
      }}
    >
      <Icon name="cloud-offline" size={18} color="textMuted" />
      <Text variant="caption" color="textMuted" style={{ flex: 1 }}>
        You are offline. Saved guides still work. Booking and reviews need a connection.
      </Text>
    </View>
  );
}
