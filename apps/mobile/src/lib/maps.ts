import { Alert, Linking, Platform } from 'react-native';

export type DirectionsPlatform = 'ios' | 'android' | 'web';

/** Builds a native or web turn-by-turn directions URL for the given coordinates. */
export function buildDirectionsUrl(
  latitude: number,
  longitude: number,
  label: string,
  os?: DirectionsPlatform,
): string {
  const targetOs: DirectionsPlatform =
    os ?? (Platform.OS === 'ios' ? 'ios' : Platform.OS === 'android' ? 'android' : 'web');
  if (targetOs === 'ios') {
    return `http://maps.apple.com/?daddr=${latitude},${longitude}&q=${encodeURIComponent(label)}`;
  }
  if (targetOs === 'android') {
    return `google.navigation:q=${latitude},${longitude}`;
  }
  return buildFallbackDirectionsUrl(latitude, longitude);
}

/** Browser-safe Google Maps directions link used on web or when a native maps app is absent. */
export function buildFallbackDirectionsUrl(latitude: number, longitude: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;
}

/** Opens native turn-by-turn directions, falling back to Google Maps in the browser. */
export async function openDirections(
  latitude: number,
  longitude: number,
  label: string,
): Promise<void> {
  const primary = buildDirectionsUrl(latitude, longitude, label);
  try {
    await Linking.openURL(primary);
  } catch {
    const fallback = buildFallbackDirectionsUrl(latitude, longitude);
    try {
      await Linking.openURL(fallback);
    } catch {
      Alert.alert('Could not open maps', 'No maps or browser app was found on this device.');
    }
  }
}

/** Computes Haversine great-circle distance in kilometers rounded to 1 decimal place. */
export function computeDistanceKm(
  fromLat: number,
  fromLng: number,
  toLat: number,
  toLng: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRad(toLat - fromLat);
  const dLng = toRad(toLng - fromLng);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(fromLat)) * Math.cos(toRad(toLat)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const km = earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(km * 10) / 10;
}
