import { registerSchema } from '@nu/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { ApiError, errorMessage } from '../../src/api/client';
import { Banner, Button, Icon, Screen, Text, TextField } from '../../src/components';
import { first } from '../../src/lib/params';
import { useAuth } from '../../src/state/AuthProvider';
import { useTheme } from '../../src/theme';

export default function Register() {
  const t = useTheme();
  const router = useRouter();
  const { register } = useAuth();
  const returnTo = first(useLocalSearchParams<{ returnTo?: string }>().returnTo);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setFormError(null);
    const parsed = registerSchema.safeParse({ name, email, password, acceptedTerms: accepted });
    if (!parsed.success) {
      const e: Record<string, string> = {};
      for (const i of parsed.error.issues) e[String(i.path[0])] ??= i.message;
      return setErrors(e);
    }
    setErrors({});
    setBusy(true);
    try {
      await register(parsed.data);
      router.replace({ pathname: '/(auth)/verify-email', params: { returnTo } });
    } catch (e) {
      setFormError(errorMessage(e));
      if (e instanceof ApiError) setErrors(e.fieldErrors());
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Text variant="title" accessibilityRole="header">Create your account</Text>
      <Text color="textMuted">It takes a minute. You can browse without an account, but you need one to save places, plan trips and request bookings.</Text>
      {formError ? <Banner kind="danger" message={formError} /> : null}
      <TextField label="Full name" value={name} onChangeText={setName} error={errors.name} autoComplete="name" autoCapitalize="words" />
      <TextField label="Email" value={email} onChangeText={setEmail} error={errors.email} autoCapitalize="none" autoComplete="email" keyboardType="email-address" placeholder="you@example.com" />
      <TextField label="Password" value={password} onChangeText={setPassword} error={errors.password} passwordToggle hint="At least 10 characters." />
      <View style={{ gap: t.spacing.xs }}>
        <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: accepted }} accessibilityLabel="I agree to the Terms and Privacy Policy" onPress={() => setAccepted((a) => !a)} style={{ flexDirection: 'row', gap: t.spacing.md, alignItems: 'center', minHeight: 48 }}>
          <View style={{ width: 28, height: 28, borderRadius: 6, borderWidth: 2, borderColor: errors.acceptedTerms ? t.colors.danger : t.colors.primary, backgroundColor: accepted ? t.colors.primary : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
            {accepted ? <Icon name="checkmark" size={18} color="textOnPrimary" /> : null}
          </View>
          <Text style={{ flex: 1 }}>I agree to the Terms and Privacy Policy</Text>
        </Pressable>
        <Button label="Read the Terms and Privacy Policy" variant="ghost" fullWidth={false} onPress={() => router.push('/settings/privacy')} />
        {errors.acceptedTerms ? <Text variant="caption" color="dangerText">{errors.acceptedTerms}</Text> : null}
      </View>
      <Button label="Create account" loading={busy} onPress={() => void submit()} />
      <Button label="I already have an account" variant="ghost" onPress={() => router.replace({ pathname: '/(auth)/login', params: { returnTo } })} />
    </Screen>
  );
}
