import { Image } from 'expo-image';
import React from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../theme';
import { Icon } from './Icon';

/** Image with a warm sand placeholder and a graceful fallback; sized by the caller (aspect ratio or height). */
export function RemoteImage({
  uri,
  alt,
  style,
}: {
  uri: string | null | undefined;
  alt?: string | null;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useTheme();
  const box = [
    {
      backgroundColor: t.colors.surfaceRaised,
      overflow: 'hidden' as const,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
    },
    style,
  ];
  if (!uri) {
    return (
      <View style={box} accessible accessibilityLabel={alt ?? 'No photo available'}>
        <Icon name="image-outline" size={28} color="textMuted" />
      </View>
    );
  }
  return (
    <View style={box}>
      <Image
        source={{ uri }}
        style={{ width: '100%', height: '100%' }}
        contentFit="cover"
        transition={220}
        accessibilityLabel={alt ?? undefined}
        recyclingKey={uri}
      />
    </View>
  );
}
