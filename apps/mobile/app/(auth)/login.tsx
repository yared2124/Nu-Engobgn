import { loginSchema } from '@nu/shared';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { ApiError, errorMessage } from '../../src/api/client';
import { Banner, Button, Card, Icon, Screen, Text, TextField } from '../../src/components';
import appLogo from '../../assets/splash-icon.png';
import { AuthDivider, GoogleAuthButton } from '../../src/features/auth/GoogleAuthButton';
import { DEMO_ACCOUNTS } from '../../src/data/seed';
import { API_URL, IS_LOCAL_API, USE_MOCK } from '../../src/config';
import { first } from '../../src/lib/params';
import { useAuth } from '../../src/state/AuthProvider';
import { ThemeProvider, darkTheme, useTheme } from '../../src/theme';

function LoginContent() {
  const t = useTheme();
  const router = useRouter();
  const { signIn } = useAuth();
  const returnTo = first(useLocalSearchParams<{ returnTo?: string }>().returnTo);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const go = () => (returnTo ? router.replace(returnTo as never) : router.replace('/(tabs)'));

  async function submit(creds = { email, password }) {
    setFormError(null);
    const parsed = loginSchema.safeParse(creds);
    if (!parsed.success) {
      const e: Record<string, string> = {};
      for (const i of parsed.error.issues) e[String(i.path[0])] ??= i.message;
      return setErrors(e);
    }
    setErrors({});
    setBusy(true);
    try {
      await signIn(parsed.data);
      go();
    } catch (e) {
      setFormError(errorMessage(e));
      if (e instanceof ApiError) setErrors(e.fieldErrors());
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen mintWash edges={['top', 'bottom', 'left', 'right']}>
      {router.canGoBack() ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() => router.back()}
          style={({ pressed }) => ({
            alignSelf: 'flex-start',
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: pressed ? t.colors.heroSurface : t.colors.glassDark,
            borderWidth: 1,
            borderColor: t.colors.glassDarkBorder,
            alignItems: 'center',
            justifyContent: 'center',
          })}
        >
          <Icon name="chevron-back" size={20} color="onMedia" />
        </Pressable>
      ) : null}

      {/* Misty Forest Welcome Hero (inspired by Screen 1) */}
      <View
        style={[
          {
            backgroundColor: t.colors.heroBg,
            borderRadius: t.radius.xl,
            padding: t.spacing.xl,
            alignItems: 'center',
            gap: t.spacing.md,
            borderWidth: 1,
            borderColor: t.colors.glassDarkBorder,
          },
          t.mode === 'light' ? t.elevation.floating : null,
        ]}
      >
        <Image
          source={appLogo}
          accessibilityLabel="Nu Engobgn app logo"
          style={{
            width: 76,
            height: 76,
            borderRadius: 20,
            borderWidth: 1,
            borderColor: t.colors.glassDarkBorder,
          }}
        />
        <View style={{ alignItems: 'center', gap: 6 }}>
          <Text variant="overline" style={{ color: t.colors.heroTextMuted }}>
            Nu Engobgn · ኑ እንጎብኝ
          </Text>
          <Text variant="title" accessibilityRole="header" style={{ color: t.colors.heroText, textAlign: 'center' }}>
            Your Next Adventure Starts Here!
          </Text>
          <Text style={{ color: t.colors.heroTextMuted, textAlign: 'center' }}>
            Plan smarter, travel better. Discover top stays, expert guides, and Ethiopian gems in one app.
          </Text>
        </View>
      </View>

      {formError ? <Banner kind="danger" message={formError} /> : null}

      <Card style={{ gap: t.spacing.md }}>
        <TextField
          label="Email"
          value={email}
          onChangeText={setEmail}
          error={errors.email}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          placeholder="you@example.com"
        />
        <TextField
          label="Password"
          value={password}
          onChangeText={setPassword}
          error={errors.password}
          passwordToggle
          autoComplete="password"
          onSubmitEditing={() => void submit()}
        />
        <Button label="Forgot password?" variant="ghost" fullWidth={false} onPress={() => router.push('/(auth)/forgot-password')} />
        <Button label="Get Started" loading={busy} onPress={() => void submit()} />
        <AuthDivider />
        <GoogleAuthButton
          disabled={busy}
          onSuccess={go}
          onError={(msg) => setFormError(msg)}
        />
      </Card>

      <Button
        label="Create an account"
        variant="secondary"
        onPress={() => router.push({ pathname: '/(auth)/register', params: { returnTo } })}
      />

      {USE_MOCK || IS_LOCAL_API ? (
        <Banner
          kind="info"
          title={USE_MOCK ? 'Mock mode: demo accounts' : 'Local shared server: demo accounts'}
          message={`Verified: ${DEMO_ACCOUNTS.verified.email}\nNot verified: ${DEMO_ACCOUNTS.unverified.email}\nPassword: ${DEMO_ACCOUNTS.verified.password}${USE_MOCK ? '' : `\nAPI: ${API_URL}`}`}
          actionLabel="Use the verified demo account"
          onAction={() => void submit(DEMO_ACCOUNTS.verified)}
        />
      ) : null}
    </Screen>
  );
}

/** Login always stays in Misty Forest dark mode even when the rest of the mobile app uses Light Mode. */
export default function Login() {
  return (
    <ThemeProvider preference="dark">
      <StatusBar style="light" />
      <Stack.Screen
        options={{
          headerShown: false,
          contentStyle: { backgroundColor: darkTheme.colors.background },
        }}
      />
      <LoginContent />
    </ThemeProvider>
  );
}
