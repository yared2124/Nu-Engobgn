import React, { useRef } from 'react';
import { Platform, View, type StyleProp, type ViewStyle } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';

export interface MapPoint {
  id: string;
  title: string;
  subtitle?: string;
  latitude: number;
  longitude: number;
}
const ETHIOPIA = { latitude: 9.1, longitude: 40.0, latitudeDelta: 12, longitudeDelta: 12 };

/**
 * Map of places (FR-DST-05). Works without location permission. If the map cannot render
 * (missing Google Maps key), the list view still shows everything.
 */
export function DestinationMap({
  points,
  onPressPoint,
  style,
  single,
}: {
  points: MapPoint[];
  onPressPoint?: (id: string) => void;
  style?: StyleProp<ViewStyle>;
  single?: boolean;
}) {
  const ref = useRef<MapView>(null);
  const first = points[0];
  const initialRegion =
    single && first
      ? {
          latitude: first.latitude,
          longitude: first.longitude,
          latitudeDelta: 0.15,
          longitudeDelta: 0.15,
        }
      : ETHIOPIA;
  return (
    <View style={[{ overflow: 'hidden', borderRadius: 12 }, style]}>
      <MapView
        ref={ref}
        style={{ flex: 1 }}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        initialRegion={initialRegion}
        accessibilityLabel="Map of places"
        scrollEnabled={!single}
        zoomEnabled={!single}
        onMapReady={() => {
          if (!single && points.length > 1)
            ref.current?.fitToCoordinates(
              points.map((p) => ({ latitude: p.latitude, longitude: p.longitude })),
              { edgePadding: { top: 60, right: 60, bottom: 60, left: 60 }, animated: false },
            );
        }}
      >
        {points.map((p) => (
          <Marker
            key={p.id}
            coordinate={{ latitude: p.latitude, longitude: p.longitude }}
            title={p.title}
            description={p.subtitle}
            onCalloutPress={() => onPressPoint?.(p.id)}
          />
        ))}
      </MapView>
    </View>
  );
}
