import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { errorMessage } from '../../src/api/client';
import { api } from '../../src/api/endpoints';
import { Banner, Button, Icon, TextField } from '../../src/components';
import { AuthScaffold } from '../../src/features/auth/AuthScaffold';
import { useTheme } from '../../src/theme';

function ForgotPasswordForm() {
  const t = useTheme();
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
      router.replace({
        pathname: '/(auth)/reset-password',
        params: { email: email.trim().toLowerCase() },
      });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {error ? <Banner kind="danger" message={error} /> : null}

      <TextField
        label="Email address*"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        autoComplete="email"
        placeholder="example@gmail.com"
        style={{ borderRadius: t.radius.md }}
      />

      <Button
        label="Send Code"
        loading={busy}
        disabled={!valid}
        leading={<Icon name="sparkles-outline" size={17} color="textOnPrimary" />}
        onPress={() => void submit()}
      />
    </>
  );
}

export default function ForgotPassword() {
  const router = useRouter();

  return (
    <AuthScaffold
      title="Forgot Password?"
      subtitle="Enter your email and we'll send a verification code instantly."
      footerPrompt="Already have an account?"
      footerActionLabel="Sign In"
      onFooterAction={() => router.replace('/(auth)/login')}
    >
      <ForgotPasswordForm />
    </AuthScaffold>
  );
}
