import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert } from 'react-native';
import { ApiError, errorMessage } from '../../src/api/client';
import { api } from '../../src/api/endpoints';
import { Banner, Button, Screen, Text, TextField } from '../../src/components';
import { MOCK_VERIFICATION_CODE, USE_MOCK } from '../../src/config';
import { first } from '../../src/lib/params';
import { useAuth } from '../../src/state/AuthProvider';

export default function VerifyEmail() {
  const router = useRouter();
  const { user, setUser, status } = useAuth();
  const returnTo = first(useLocalSearchParams<{ returnTo?: string }>().returnTo);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const done = () => (returnTo ? router.replace(returnTo as never) : router.replace('/(tabs)'));

  async function verify() {
    setError(null);
    setBusy(true);
    try {
      const r = await api.auth.verifyEmail(code.trim());
      setUser(r.user);
      done();
    } catch (e) {
      setError(e instanceof ApiError ? (e.fieldErrors().code ?? e.message) : errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  async function resend() {
    try {
      await api.auth.resendVerification();
      Alert.alert('Code sent', `We sent a new code to ${user?.pendingEmail ?? user?.email}.`);
    } catch (e) {
      Alert.alert('Could not send the code', errorMessage(e));
    }
  }
  if (status === 'guest')
    return (
      <Screen>
        <Banner
          kind="warning"
          message="Log in first to verify your email."
          actionLabel="Log in"
          onAction={() => router.replace('/(auth)/login')}
        />
      </Screen>
    );

  return (
    <Screen>
      <Text variant="title" accessibilityRole="header">
        Verify your email
      </Text>
      <Text color="textMuted">
        Enter the 6-digit code we sent to {user?.pendingEmail ?? user?.email}. You need a verified
        email to write reviews and send booking requests.
      </Text>
      {USE_MOCK ? (
        <Banner
          kind="info"
          title="Mock mode"
          message={`No email is sent. Use the code ${MOCK_VERIFICATION_CODE}.`}
        />
      ) : null}
      {error ? <Banner kind="danger" message={error} /> : null}
      <TextField
        label="Verification code"
        value={code}
        onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))}
        keyboardType="number-pad"
        maxLength={6}
        autoComplete="one-time-code"
        placeholder="123456"
      />
      <Button
        label="Verify email"
        loading={busy}
        disabled={code.length !== 6}
        onPress={() => void verify()}
      />
      <Button label="Send a new code" variant="secondary" onPress={() => void resend()} />
      <Button label="Skip for now" variant="ghost" onPress={done} />
    </Screen>
  );
}
