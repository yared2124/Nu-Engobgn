import { loginSchema } from '@nu/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';
import { ApiError, errorMessage } from '../../src/api/client';
import { Banner, Button, Card, Icon, Screen, Text, TextField } from '../../src/components';
import { DEMO_ACCOUNTS } from '../../src/data/seed';
import { IS_LOCAL_API, USE_MOCK } from '../../src/config';
import { first } from '../../src/lib/params';
import { useAuth } from '../../src/state/AuthProvider';
import { useTheme } from '../../src/theme';

export default function Login() {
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
    <Screen>
      <View
        style={[
          {
            backgroundColor: t.colors.heroBg,
            borderRadius: t.radius.xl,
            padding: t.spacing.xl,
            alignItems: 'center',
            gap: t.spacing.sm,
          },
          t.mode === 'light' ? t.elevation.floating : null,
        ]}
      >
        <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: t.colors.heroSurface, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="earth" size={34} color="highlight" />
        </View>
        <Text variant="overline" style={{ color: t.colors.heroTextMuted }}>Nu Engobgn</Text>
        <Text variant="title" accessibilityRole="header" style={{ color: t.colors.heroText, textAlign: 'center' }}>Welcome back</Text>
        <Text style={{ color: t.colors.heroTextMuted, textAlign: 'center' }}>Log in to save places, plan trips, and send booking requests.</Text>
      </View>

      {formError ? <Banner kind="danger" message={formError} /> : null}

      <Card style={{ gap: t.spacing.md }}>
        <TextField label="Email" value={email} onChangeText={setEmail} error={errors.email} autoCapitalize="none" autoComplete="email" keyboardType="email-address" placeholder="you@example.com" />
        <TextField label="Password" value={password} onChangeText={setPassword} error={errors.password} passwordToggle autoComplete="password" onSubmitEditing={() => void submit()} />
        <Button label="Forgot password?" variant="ghost" fullWidth={false} onPress={() => router.push('/(auth)/forgot-password')} />
        <Button label="Log in" loading={busy} onPress={() => void submit()} />
      </Card>

      <View style={{ gap: t.spacing.sm }}>
        <Button label="Create an account" variant="secondary" onPress={() => router.push({ pathname: '/(auth)/register', params: { returnTo } })} />
        <Button label="Browse as guest" variant="ghost" onPress={() => router.replace('/(tabs)')} />
      </View>

      {USE_MOCK || IS_LOCAL_API ? (
        <Banner kind="info" title={USE_MOCK ? 'Mock mode: demo accounts' : 'Local shared server: demo accounts'} message={`Verified: ${DEMO_ACCOUNTS.verified.email}\nNot verified: ${DEMO_ACCOUNTS.unverified.email}\nPassword: ${DEMO_ACCOUNTS.verified.password}`} actionLabel="Use the verified demo account" onAction={() => void submit(DEMO_ACCOUNTS.verified)} />
      ) : null}
    </Screen>
  );
}
