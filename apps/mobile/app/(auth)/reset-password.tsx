import { LIMITS } from '@nu/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert } from 'react-native';
import { ApiError, errorMessage } from '../../src/api/client';
import { api } from '../../src/api/endpoints';
import { Banner, Button, Screen, Text, TextField } from '../../src/components';
import { MOCK_VERIFICATION_CODE, USE_MOCK } from '../../src/config';
import { first } from '../../src/lib/params';

export default function ResetPassword() {
  const router = useRouter();
  const email = first(useLocalSearchParams<{ email?: string }>().email) ?? '';
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (password.length < LIMITS.PASSWORD_MIN)
      return setErrors({ newPassword: `Use at least ${LIMITS.PASSWORD_MIN} characters.` });
    setErrors({});
    setBusy(true);
    setError(null);
    try {
      await api.auth.resetPassword({ email, code, newPassword: password });
      Alert.alert('Password updated', 'Please log in with your new password.');
      router.replace('/(auth)/login');
    } catch (e) {
      if (e instanceof ApiError) setErrors({ ...e.fieldErrors() });
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Screen>
      <Text variant="title" accessibilityRole="header">
        Choose a new password
      </Text>
      <Text color="textMuted">
        Enter the code we sent to {email || 'your email'} and a new password. You will be logged out
        on other devices.
      </Text>
      {USE_MOCK ? (
        <Banner kind="info" title="Mock mode" message={`Use the code ${MOCK_VERIFICATION_CODE}.`} />
      ) : null}
      {error ? <Banner kind="danger" message={error} /> : null}
      <TextField
        label="Reset code"
        value={code}
        onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))}
        keyboardType="number-pad"
        error={errors.code}
        maxLength={6}
      />
      <TextField
        label="New password"
        value={password}
        onChangeText={setPassword}
        passwordToggle
        error={errors.newPassword}
        hint={`At least ${LIMITS.PASSWORD_MIN} characters.`}
      />
      <Button
        label="Update password"
        loading={busy}
        disabled={code.length !== 6 || !password}
        onPress={() => void submit()}
      />
    </Screen>
  );
}
