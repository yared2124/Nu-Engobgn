import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import appLogo from '../../../assets/splash-icon.png';
import { Icon, MintBackdrop, OfflineBanner, Text } from '../../components';
import { ThemeProvider, darkTheme, useTheme } from '../../theme';

interface AuthScaffoldProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footerPrompt: string;
  footerActionLabel: string;
  onFooterAction: () => void;
  showBack?: boolean;
}

function AuthScaffoldInner({
  title,
  subtitle,
  children,
  footerPrompt,
  footerActionLabel,
  onFooterAction,
  showBack,
}: AuthScaffoldProps) {
  const t = useTheme();
  const router = useRouter();
  const canGoBack = showBack ?? router.canGoBack();

  return (
    <SafeAreaView
      edges={['top', 'bottom', 'left', 'right']}
      style={{ flex: 1, backgroundColor: t.colors.background }}
    >
      <MintBackdrop height={300} />
      <OfflineBanner />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            flexGrow: 1,
            paddingHorizontal: t.spacing.xl,
            paddingTop: t.spacing.sm,
            paddingBottom: t.spacing.xl,
            justifyContent: 'space-between',
          }}
        >
          <View style={{ gap: t.spacing.xl }}>
            {/* Minimal Top Action Bar */}
            <View
              style={{
                minHeight: 44,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              {canGoBack ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Go back"
                  onPress={() => router.back()}
                  style={({ pressed }) => ({
                    width: 42,
                    height: 42,
                    borderRadius: 21,
                    backgroundColor: pressed ? t.colors.heroSurface : t.colors.glassDark,
                    borderWidth: 1,
                    borderColor: t.colors.glassDarkBorder,
                    alignItems: 'center',
                    justifyContent: 'center',
                  })}
                >
                  <Icon name="arrow-back" size={20} color="onMedia" />
                </Pressable>
              ) : (
                <View style={{ width: 42, height: 42 }} />
              )}
              <View style={{ width: 42, height: 42 }} />
            </View>

            {/* Centered Logo Emblem + Editorial Heading */}
            <View style={{ alignItems: 'center', gap: t.spacing.md, marginTop: -8 }}>
              <View
                style={{
                  width: 96,
                  height: 96,
                  borderRadius: 48,
                  backgroundColor: t.colors.primarySoft,
                  borderWidth: 1,
                  borderColor: t.colors.glassDarkBorder,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Image
                  source={appLogo}
                  accessibilityLabel="Nu Engobgn logo"
                  style={{
                    width: 78,
                    height: 78,
                    borderRadius: 22,
                  }}
                />
              </View>

              <View style={{ alignItems: 'center', gap: 6, paddingHorizontal: t.spacing.sm }}>
                <Text
                  variant="display"
                  accessibilityRole="header"
                  style={{
                    fontSize: 28,
                    lineHeight: 34,
                    letterSpacing: -0.4,
                    textAlign: 'center',
                  }}
                >
                  {title}
                </Text>
                <Text
                  color="textMuted"
                  style={{
                    textAlign: 'center',
                    fontSize: 14,
                    lineHeight: 20,
                    maxWidth: 310,
                  }}
                >
                  {subtitle}
                </Text>
              </View>
            </View>

            {/* Open Cardless Form Area */}
            <View style={{ gap: t.spacing.md + 2 }}>{children}</View>
          </View>

          {/* Bottom Pinned Account Switch Footer */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              paddingTop: t.spacing.xl,
            }}
          >
            <Text variant="caption" color="textMuted" style={{ fontSize: 13 }}>
              {footerPrompt}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={footerActionLabel}
              onPress={onFooterAction}
              hitSlop={10}
            >
              <Text variant="label" color="text" style={{ fontSize: 13 }}>
                {footerActionLabel}
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/**
 * Shared dark-mode auth shell matching the cardless editorial form UX
 * for Login, Registration, and Forgot Password screens.
 */
export function AuthScaffold(props: AuthScaffoldProps) {
  return (
    <ThemeProvider preference="dark">
      <StatusBar style="light" />
      <Stack.Screen
        options={{
          headerShown: false,
          contentStyle: { backgroundColor: darkTheme.colors.background },
        }}
      />
      <AuthScaffoldInner {...props} />
    </ThemeProvider>
  );
}
