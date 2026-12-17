import React from 'react';
import { Alert, Pressable } from 'react-native';
import { errorMessage } from '../api/client';
import { saveGuide } from '../features/offline/offlineStore';
import { useToggleFavorite } from '../features/destinations';
import { useIsOnline } from '../state/NetworkProvider';
import { useSettings } from '../state/SettingsProvider';
import { useRequireAuth } from '../state/AuthProvider';
import { useTheme } from '../theme';
import { Icon } from './Icon';

/** Heart toggle. Guests are sent to login and returned here afterwards (UX-06). */
export function FavoriteButton({
  id,
  isFavorite,
  overlay,
}: {
  id: string;
  isFavorite: boolean;
  overlay?: boolean;
}) {
  const t = useTheme();
  const requireAuth = useRequireAuth();
  const toggle = useToggleFavorite();
  const online = useIsOnline();
  const { settings } = useSettings();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={isFavorite ? 'Remove from saved places' : 'Save this place'}
      accessibilityState={{ selected: isFavorite }}
      hitSlop={6}
      onPress={() => {
        if (!requireAuth()) return;
        if (!online) return Alert.alert('You are offline', 'Saving places needs a connection.');
        toggle.mutate(
          { id, makeFavorite: !isFavorite },
          {
            onSuccess: () => {
              if (!isFavorite && settings.downloadAllSaved) void saveGuide(id).catch(() => {});
            },
            onError: (e) => Alert.alert('Could not update saved places', errorMessage(e)),
          },
        );
      }}
      style={({ pressed }) => [
        {
          width: 42,
          height: 42,
          borderRadius: 21,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: overlay
            ? t.colors.glassLight
            : pressed
              ? t.colors.accentSoft
              : 'transparent',
          borderWidth: overlay ? 1 : 0,
          borderColor: overlay ? t.colors.glassLightBorder : 'transparent',
          transform: [{ scale: pressed ? 0.92 : 1 }],
        },
        overlay && t.mode === 'light' ? t.elevation.subtle : null,
      ]}
    >
      <Icon
        name={isFavorite ? 'heart' : 'heart-outline'}
        size={21}
        color={isFavorite ? 'accent' : 'text'}
      />
    </Pressable>
  );
}
