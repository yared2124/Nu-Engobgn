import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { errorMessage } from '../../src/api/client';
import { api } from '../../src/api/endpoints';
import { Banner, Button, Screen, Text, TextField } from '../../src/components';

export default function ForgotPassword() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const valid = /^\S+@\S+\.\S+$/.test(email.trim());

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      await api.auth.forgotPassword(email.trim().toLowerCase());
      router.replace({ pathname: '/(auth)/reset-password', params: { email: email.trim().toLowerCase() } });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Screen>
      <Text variant="title" accessibilityRole="header">Reset your password</Text>
      <Text color="textMuted">Enter your email. If an account exists, we will send a code to reset your password.</Text>
      {error ? <Banner kind="danger" message={error} /> : null}
      <TextField label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
      <Button label="Send reset code" loading={busy} disabled={!valid} onPress={() => void submit()} />
    </Screen>
  );
}
