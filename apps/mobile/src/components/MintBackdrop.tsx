import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useTheme } from '../theme';

/**
 * Atmospheric misty mint-green top wash that fades seamlessly into the screen canvas,
 * mirroring the signature top backdrop of the Misty Forest & Lush Emerald theme.
 */
export function MintBackdrop({ height = 240 }: { height?: number }) {
  const t = useTheme();
  const id = t.mode === 'dark' ? 'nuMintWashDark' : 'nuMintWashLight';
  return (
    <View pointerEvents="none" style={[styles.container, { height }]}>
      <Svg width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={t.colors.mintWash} stopOpacity="1" />
            <Stop offset="60%" stopColor={t.colors.mintWash} stopOpacity="0.45" />
            <Stop offset="100%" stopColor={t.colors.background} stopOpacity="0" />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

/**
 * Vertical dark scrim gradient used over destination photography so white overlay text stays legible.
 */
export function PhotoScrim({
  height = 160,
  intensity = 0.72,
}: {
  height?: number;
  intensity?: number;
}) {
  const t = useTheme();
  return (
    <View pointerEvents="none" style={[styles.bottomScrim, { height }]}>
      <Svg width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="nuPhotoScrim" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={t.colors.scrimBase} stopOpacity="0" />
            <Stop offset="45%" stopColor={t.colors.scrimBase} stopOpacity={intensity * 0.55} />
            <Stop offset="100%" stopColor={t.colors.scrimBase} stopOpacity={intensity} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#nuPhotoScrim)" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  bottomScrim: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
});
