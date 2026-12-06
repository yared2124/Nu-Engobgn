import { loginSchema } from '@nu/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';
import { ApiError, errorMessage } from '../../src/api/client';
import { Banner, Button, Icon, Screen, Text, TextField } from '../../src/components';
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
      <View style={{ alignItems: 'center', gap: t.spacing.sm, paddingVertical: t.spacing.lg }}>
        <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: t.colors.primary, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="earth" size={40} color="textOnPrimary" />
        </View>
        <Text variant="title" accessibilityRole="header">Welcome back</Text>
        <Text color="textMuted">Log in to save places, plan trips and send booking requests.</Text>
      </View>
      {formError ? <Banner kind="danger" message={formError} /> : null}
      <TextField label="Email" value={email} onChangeText={setEmail} error={errors.email} autoCapitalize="none" autoComplete="email" keyboardType="email-address" placeholder="you@example.com" />
      <TextField label="Password" value={password} onChangeText={setPassword} error={errors.password} passwordToggle autoComplete="password" onSubmitEditing={() => void submit()} />
      <Button label="Forgot password?" variant="ghost" fullWidth={false} onPress={() => router.push('/(auth)/forgot-password')} />
      <Button label="Log in" loading={busy} onPress={() => void submit()} />
      <Button label="Create an account" variant="secondary" onPress={() => router.push({ pathname: '/(auth)/register', params: { returnTo } })} />
      <Button label="Browse as guest" variant="ghost" onPress={() => router.replace('/(tabs)')} />
      {USE_MOCK || IS_LOCAL_API ? (
        <Banner kind="info" title={USE_MOCK ? 'Mock mode: demo accounts' : 'Local shared server: demo accounts'} message={`Verified: ${DEMO_ACCOUNTS.verified.email}\nNot verified: ${DEMO_ACCOUNTS.unverified.email}\nPassword: ${DEMO_ACCOUNTS.verified.password}`} actionLabel="Use the verified demo account" onAction={() => void submit(DEMO_ACCOUNTS.verified)} />
      ) : null}
    </Screen>
  );
}
