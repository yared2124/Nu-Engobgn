import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert } from 'react-native';
import { ApiError, errorMessage } from '../../src/api/client';
import { Banner, Button, Screen, Text, TextField } from '../../src/components';
import { confirm } from '../../src/lib/alert';
import { useAuth } from '../../src/state/AuthProvider';

export default function DeleteAccount() {
  const router = useRouter();
  const { deleteAccount, status } = useAuth();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (status !== 'authed')
    return (
      <Screen>
        <Banner kind="warning" message="Log in to manage your account." />
      </Screen>
    );

  function ask() {
    confirm({
      title: 'Delete your account?',
      message: 'This cannot be undone.',
      confirmLabel: 'Delete account',
      destructive: true,
      onConfirm: async () => {
        setBusy(true);
        setError(null);
        try {
          await deleteAccount(password);
          Alert.alert('Account deleted', 'Your personal data will be removed within 30 days.');
          router.replace('/(tabs)');
        } catch (e) {
          setError(
            e instanceof ApiError && e.fieldErrors().password
              ? e.fieldErrors().password!
              : errorMessage(e),
          );
        } finally {
          setBusy(false);
        }
      },
    });
  }
  return (
    <Screen>
      <Text variant="title" accessibilityRole="header">
        Delete account
      </Text>
      <Banner
        kind="danger"
        title="This permanently removes your data"
        message="Your profile, saved places, trips, notifications and reviews are deleted. Booking requests are kept in anonymised form so records stay accurate. Pending requests are not cancelled with the provider."
      />
      {error ? <Banner kind="danger" message={error} /> : null}
      <TextField
        label="Enter your password to confirm"
        value={password}
        onChangeText={setPassword}
        passwordToggle
      />
      <Button
        label="Delete my account"
        variant="danger"
        loading={busy}
        disabled={!password}
        onPress={ask}
      />
      <Button label="Keep my account" variant="ghost" onPress={() => router.back()} />
    </Screen>
  );
}
