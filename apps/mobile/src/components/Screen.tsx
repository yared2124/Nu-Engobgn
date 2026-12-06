import React from 'react';
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, View, type ViewStyle } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { useTheme } from '../theme';
import { OfflineBanner } from './OfflineBanner';

export interface ScreenProps {
  children: React.ReactNode;
  scroll?: boolean;
  padded?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  edges?: Edge[];
  footer?: React.ReactNode; // pinned below the scroll area (primary action)
  contentStyle?: ViewStyle;
}

/** Standard screen frame: safe area, offline banner, optional scroll with pull-to-refresh, optional pinned footer. */
export function Screen({ children, scroll = true, padded = true, refreshing, onRefresh, edges = ['bottom', 'left', 'right'], footer, contentStyle }: ScreenProps) {
  const t = useTheme();
  const pad = padded ? { padding: t.screenPadding, gap: t.spacing.lg } : { gap: t.spacing.lg };
  return (
    <SafeAreaView edges={edges} style={{ flex: 1, backgroundColor: t.colors.background }}>
      <OfflineBanner />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {scroll ? (
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={[pad, { paddingBottom: t.spacing.xxxl }, contentStyle]}
            refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={t.colors.primary} /> : undefined}
          >
            {children}
          </ScrollView>
        ) : (
          <View style={[{ flex: 1 }, padded && { padding: t.screenPadding }, contentStyle]}>{children}</View>
        )}
        {footer ? <View style={{ padding: t.screenPadding, backgroundColor: t.colors.surface, borderTopWidth: 1, borderTopColor: t.colors.border }}>{footer}</View> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
