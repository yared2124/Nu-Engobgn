import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { useTheme } from '../theme';
import { MintBackdrop } from './MintBackdrop';
import { OfflineBanner } from './OfflineBanner';

export interface ScreenProps {
  children: React.ReactNode;
  scroll?: boolean;
  padded?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  edges?: Edge[];
  header?: React.ReactNode; // pinned above the scroll area
  overlayHeader?: React.ReactNode; // floating fixed header overlaid on top (e.g. over full-bleed hero media)
  footer?: React.ReactNode; // pinned below the scroll area (primary action)
  contentStyle?: ViewStyle;
  /** Draws the subtle misty mint-green top wash behind screen content. */
  mintWash?: boolean;
  /** Reserves extra scroll space at the bottom so content clears the floating tab bar. */
  tabBarSpace?: boolean;
}

/** Standard screen frame: safe area, optional pinned/overlay header, offline banner, optional scroll with pull-to-refresh, optional pinned footer. */
export function Screen({
  children,
  scroll = true,
  padded = true,
  refreshing,
  onRefresh,
  edges = ['bottom', 'left', 'right'],
  header,
  overlayHeader,
  footer,
  contentStyle,
  mintWash = false,
  tabBarSpace = false,
}: ScreenProps) {
  const t = useTheme();
  const [scrolled, setScrolled] = useState(false);
  const pad = padded
    ? {
        padding: t.screenPadding,
        ...(header ? { paddingTop: t.spacing.sm } : null),
        gap: t.spacing.lg,
      }
    : { gap: t.spacing.lg };
  const bottomPad = tabBarSpace ? 116 : t.spacing.xxxl;

  const handleScroll = header
    ? (e: NativeSyntheticEvent<NativeScrollEvent>) => {
        const next = e.nativeEvent.contentOffset.y > 4;
        setScrolled((prev) => (prev === next ? prev : next));
      }
    : undefined;

  return (
    <SafeAreaView edges={edges} style={{ flex: 1, backgroundColor: t.colors.background }}>
      {mintWash ? <MintBackdrop /> : null}
      {header ? (
        <View
          style={{
            paddingHorizontal: t.screenPadding,
            paddingTop: t.spacing.sm,
            paddingBottom: t.spacing.sm,
            borderBottomWidth: 1,
            borderBottomColor: scrolled ? t.colors.border : 'transparent',
            zIndex: 10,
          }}
        >
          {header}
        </View>
      ) : null}
      <OfflineBanner />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {scroll ? (
          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            onScroll={handleScroll}
            scrollEventThrottle={header ? 16 : undefined}
            contentContainerStyle={[pad, { paddingBottom: bottomPad }, contentStyle]}
            refreshControl={
              onRefresh ? (
                <RefreshControl
                  refreshing={!!refreshing}
                  onRefresh={onRefresh}
                  tintColor={t.colors.primary}
                />
              ) : undefined
            }
          >
            {children}
          </ScrollView>
        ) : (
          <View style={[{ flex: 1 }, padded && { padding: t.screenPadding }, contentStyle]}>
            {children}
          </View>
        )}
        {footer ? (
          <View
            style={[
              {
                paddingHorizontal: t.screenPadding,
                paddingVertical: t.spacing.md,
                backgroundColor: t.colors.surface,
                borderTopWidth: 1,
                borderTopColor: t.colors.border,
              },
              t.mode === 'light' ? t.elevation.sheet : null,
            ]}
          >
            {footer}
          </View>
        ) : null}
      </KeyboardAvoidingView>
      {overlayHeader ? (
        <View
          pointerEvents="box-none"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            zIndex: 20,
          }}
        >
          {overlayHeader}
        </View>
      ) : null}
    </SafeAreaView>
  );
}
