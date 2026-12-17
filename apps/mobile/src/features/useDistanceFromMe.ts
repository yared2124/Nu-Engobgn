import * as Location from 'expo-location';
import { useCallback, useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { computeDistanceKm } from '../lib/maps';

/**
 * Computes straight-line distance from the traveler's device to target coordinates.
 * Never prompts automatically on mount; only reads location silently if permission was already granted.
 */
export function useDistanceFromMe(
  latitude: number | null | undefined,
  longitude: number | null | undefined,
): {
  distanceKm: number | undefined;
  loading: boolean;
  requestDistance: () => Promise<void>;
} {
  const [distanceKm, setDistanceKm] = useState<number | undefined>(undefined);
  const [loading, setLoading] = useState(false);

  const measureFromCoords = useCallback(
    async (promptIfNeeded: boolean) => {
      if (latitude == null || longitude == null) return;
      setLoading(true);
      try {
        const perm = promptIfNeeded
          ? await Location.requestForegroundPermissionsAsync()
          : await Location.getForegroundPermissionsAsync();
        if (perm.status !== 'granted') {
          if (promptIfNeeded) {
            Alert.alert(
              'Location is off',
              'Allow location access in settings to see your distance from this place.',
            );
          }
          return;
        }
        const cached = promptIfNeeded ? null : await Location.getLastKnownPositionAsync();
        const pos =
          cached ??
          (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
        setDistanceKm(
          computeDistanceKm(pos.coords.latitude, pos.coords.longitude, latitude, longitude),
        );
      } catch {
        if (promptIfNeeded) {
          Alert.alert('Could not locate you', 'GPS signal is unavailable right now.');
        }
      } finally {
        setLoading(false);
      }
    },
    [latitude, longitude],
  );

  useEffect(() => {
    setDistanceKm(undefined);
    if (latitude == null || longitude == null) return;
    void measureFromCoords(false);
  }, [latitude, longitude, measureFromCoords]);

  const requestDistance = useCallback(() => measureFromCoords(true), [measureFromCoords]);

  return { distanceKm, loading, requestDistance };
}
