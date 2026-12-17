import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  View,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { errorMessage } from '../../api/client';
import { Button, Icon, Text, TextField } from '../../components';
import { GOOGLE_AUTH_CONFIG, HAS_GOOGLE_CLIENT_ID, IS_LOCAL_API, USE_MOCK } from '../../config';
import { useAuth } from '../../state/AuthProvider';
import { googleBrand, useTheme } from '../../theme';

WebBrowser.maybeCompleteAuthSession();

interface GoogleAuthButtonProps {
  onSuccess: () => void;
  onError: (message: string) => void;
  disabled?: boolean;
  label?: string;
}

function GoogleLogo({ size = 20 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        fill={googleBrand.blue}
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64Z"
      />
      <Path
        fill={googleBrand.green}
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.29v3.1A12 12 0 0 0 12 24Z"
      />
      <Path
        fill={googleBrand.yellow}
        d="M5.29 14.29A7.2 7.2 0 0 1 4.91 12c0-.79.14-1.56.38-2.29v-3.1H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.39l4-3.1Z"
      />
      <Path
        fill={googleBrand.red}
        d="M12 4.76c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.61l4 3.1C6.23 6.87 8.88 4.76 12 4.76Z"
      />
    </Svg>
  );
}

function GoogleButtonChrome({
  label,
  loading,
  disabled,
  onPress,
}: {
  label: string;
  loading: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  const t = useTheme();
  const isDisabled = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        {
          minHeight: 52,
          paddingHorizontal: t.spacing.lg,
          borderRadius: t.radius.full,
          borderWidth: 1,
          borderColor: t.colors.border,
          backgroundColor: pressed ? t.colors.surfaceRaised : t.colors.surface,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: t.spacing.md,
          opacity: isDisabled ? 0.55 : 1,
          transform: [{ scale: pressed && !isDisabled ? 0.985 : 1 }],
        },
        t.mode === 'light' ? t.elevation.subtle : null,
      ]}
    >
      {loading ? <ActivityIndicator color={t.colors.primary} /> : <GoogleLogo size={20} />}
      <Text variant="label" style={{ fontSize: 15 }}>
        {label}
      </Text>
    </Pressable>
  );
}

/** Live Google OAuth 2.0 flow powered by expo-auth-session when client IDs are configured in .env. */
function RealGoogleAuthButton({
  onSuccess,
  onError,
  disabled,
  label = 'Continue with Google',
}: GoogleAuthButtonProps) {
  const { signInWithGoogle } = useAuth();
  const [busy, setBusy] = useState(false);

  const [request, response, promptAsync] = Google.useAuthRequest({
    webClientId: GOOGLE_AUTH_CONFIG.webClientId || undefined,
    androidClientId: GOOGLE_AUTH_CONFIG.androidClientId || undefined,
    iosClientId: GOOGLE_AUTH_CONFIG.iosClientId || undefined,
    scopes: ['openid', 'profile', 'email'],
  });

  useEffect(() => {
    if (!response) return;
    if (response.type === 'cancel' || response.type === 'dismiss') {
      setBusy(false);
      return;
    }
    if (response.type === 'error') {
      setBusy(false);
      onError(response.error?.message ?? 'Google sign-in could not be completed.');
      return;
    }
    if (response.type !== 'success') return;

    const accessToken = response.authentication?.accessToken;
    const idToken = response.authentication?.idToken ?? undefined;
    if (!accessToken) {
      setBusy(false);
      onError('Google did not return an access token. Check your OAuth Client ID configuration.');
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (!res.ok) throw new Error('Could not fetch your Google profile.');
        const profile = (await res.json()) as { email?: string; name?: string; picture?: string };
        if (!profile.email) throw new Error('Your Google account did not share an email address.');
        await signInWithGoogle({
          accessToken,
          idToken,
          email: profile.email,
          name: profile.name?.trim() || profile.email.split('@')[0] || 'Traveler',
          imageUrl: profile.picture ?? null,
        });
        if (!cancelled) onSuccess();
      } catch (e) {
        if (!cancelled)
          onError(errorMessage(e, e instanceof Error ? e.message : 'Google sign-in failed.'));
      } finally {
        if (!cancelled) setBusy(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [response, signInWithGoogle, onSuccess, onError]);

  async function handlePress() {
    setBusy(true);
    try {
      const result = await promptAsync();
      if (result.type === 'cancel' || result.type === 'dismiss') setBusy(false);
    } catch (e) {
      setBusy(false);
      onError(errorMessage(e, 'Could not open Google sign-in.'));
    }
  }

  return (
    <GoogleButtonChrome
      label={label}
      loading={busy}
      disabled={disabled || !request}
      onPress={() => void handlePress()}
    />
  );
}

const QUICK_GOOGLE_ACCOUNT = {
  name: 'Selamawit Bekele',
  email: 'selam.traveler@gmail.com',
};

/** Local dev / mock fallback when no Google OAuth Client ID is set in apps/mobile/.env yet. */
function DevGoogleAuthButton({
  onSuccess,
  onError,
  disabled,
  label = 'Continue with Google',
}: GoogleAuthButtonProps) {
  const t = useTheme();
  const { signInWithGoogle } = useAuth();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [modalError, setModalError] = useState<string | null>(null);

  async function complete(account: { name: string; email: string }) {
    const cleanEmail = account.email.trim().toLowerCase();
    const cleanName = account.name.trim() || cleanEmail.split('@')[0] || 'Traveler';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setModalError('Enter a valid Gmail or email address.');
      return;
    }
    setModalError(null);
    setBusy(true);
    try {
      await signInWithGoogle({
        idToken: `dev-google:${cleanEmail}`,
        email: cleanEmail,
        name: cleanName,
      });
      setOpen(false);
      setName('');
      setEmail('');
      onSuccess();
    } catch (e) {
      const msg = errorMessage(e, 'Google sign-in failed.');
      setModalError(msg);
      onError(msg);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <GoogleButtonChrome
        label={label}
        loading={busy}
        disabled={disabled}
        onPress={() => {
          setModalError(null);
          setOpen(true);
        }}
      />

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!busy) setOpen(false);
        }}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{
            flex: 1,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            justifyContent: 'center',
            padding: t.screenPadding,
          }}
        >
          <View
            style={[
              {
                backgroundColor: t.colors.surface,
                borderRadius: t.radius.xl,
                padding: t.spacing.xl,
                gap: t.spacing.md,
                borderWidth: 1,
                borderColor: t.colors.border,
              },
              t.elevation.floating,
            ]}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: t.spacing.sm,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm }}>
                <GoogleLogo size={22} />
                <Text variant="heading">Sign in with Google</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close"
                disabled={busy}
                onPress={() => setOpen(false)}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon name="close" size={20} color="textMuted" />
              </Pressable>
            </View>

            <Text variant="caption" color="textMuted">
              Choose an account or enter your Gmail address to continue to Nu Engobgn.
            </Text>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Continue as ${QUICK_GOOGLE_ACCOUNT.name}`}
              disabled={busy}
              onPress={() => void complete(QUICK_GOOGLE_ACCOUNT)}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: t.spacing.md,
                padding: t.spacing.md,
                borderRadius: t.radius.md,
                borderWidth: 1,
                borderColor: t.colors.border,
                backgroundColor: pressed ? t.colors.surfaceRaised : t.colors.background,
              })}
            >
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: t.colors.primarySoft,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text variant="label" style={{ color: t.colors.primaryOnSoft }}>
                  SB
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="bodyStrong">{QUICK_GOOGLE_ACCOUNT.name}</Text>
                <Text variant="caption" color="textMuted">
                  {QUICK_GOOGLE_ACCOUNT.email}
                </Text>
              </View>
              <Icon name="chevron-forward" size={18} color="textMuted" />
            </Pressable>

            <AuthDivider label="or use your Gmail" />

            <TextField
              label="Gmail address"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              placeholder="yourname@gmail.com"
              error={modalError ?? undefined}
            />
            <TextField
              label="Full name (optional)"
              value={name}
              onChangeText={setName}
              autoCapitalize="words"
              autoComplete="name"
              placeholder="Your name"
            />

            <Button
              label="Continue with this Gmail"
              loading={busy}
              disabled={!email.trim()}
              onPress={() => void complete({ name, email })}
            />

            <Text variant="caption" color="textMuted" style={{ textAlign: 'center', fontSize: 11 }}>
              Dev mode preview · Add free EXPO_PUBLIC_GOOGLE_*_CLIENT_ID in .env for live Google
              OAuth.
            </Text>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

export function GoogleAuthButton(props: GoogleAuthButtonProps) {
  if (HAS_GOOGLE_CLIENT_ID) return <RealGoogleAuthButton {...props} />;
  if (USE_MOCK || IS_LOCAL_API || __DEV__) return <DevGoogleAuthButton {...props} />;
  return null;
}

export function AuthDivider({ label = 'or' }: { label?: string }) {
  const t = useTheme();
  return (
    <View
      style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.md, marginVertical: 2 }}
    >
      <View style={{ flex: 1, height: 1, backgroundColor: t.colors.border }} />
      <Text variant="caption" color="textMuted">
        {label}
      </Text>
      <View style={{ flex: 1, height: 1, backgroundColor: t.colors.border }} />
    </View>
  );
}
