import { registerSchema } from '@nu/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { ApiError, errorMessage } from '../../src/api/client';
import { Banner, Button, Icon, Text, TextField } from '../../src/components';
import { AuthScaffold } from '../../src/features/auth/AuthScaffold';
import { AuthDivider, GoogleAuthButton } from '../../src/features/auth/GoogleAuthButton';
import { first } from '../../src/lib/params';
import { useAuth } from '../../src/state/AuthProvider';
import { useTheme } from '../../src/theme';

function RegisterForm() {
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

  const go = () => (returnTo ? router.replace(returnTo as never) : router.replace('/(tabs)'));
  const fieldStyle = { borderRadius: t.radius.md };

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
    <>
      {formError ? <Banner kind="danger" message={formError} /> : null}

      <TextField
        label="Full Name*"
        value={name}
        onChangeText={setName}
        error={errors.name}
        autoComplete="name"
        autoCapitalize="words"
        placeholder="Abebe Bikila"
        style={fieldStyle}
      />

      <TextField
        label="Email address*"
        value={email}
        onChangeText={setEmail}
        error={errors.email}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        placeholder="example@gmail.com"
        style={fieldStyle}
      />

      <TextField
        label="Password*"
        value={password}
        onChangeText={setPassword}
        error={errors.password}
        passwordToggle
        placeholder="At least 10 characters"
        style={fieldStyle}
      />

      <View style={{ gap: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: accepted }}
            accessibilityLabel="I agree to the Terms and Privacy Policy"
            onPress={() => setAccepted((a) => !a)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 40, flex: 1 }}
          >
            <View
              style={{
                width: 20,
                height: 20,
                borderRadius: 6,
                borderWidth: 1.5,
                borderColor: errors.acceptedTerms
                  ? t.colors.danger
                  : accepted
                    ? t.colors.primary
                    : t.colors.border,
                backgroundColor: accepted ? t.colors.primary : 'transparent',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {accepted ? <Icon name="checkmark" size={14} color="textOnPrimary" /> : null}
            </View>
            <Text variant="caption" color="textMuted" style={{ flex: 1, fontSize: 12.5 }}>
              I agree to the Terms &amp; Privacy Policy
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Read terms"
            onPress={() => router.push('/settings/privacy')}
            hitSlop={8}
          >
            <Text variant="caption" color="primary" style={{ fontSize: 12.5 }}>
              Read
            </Text>
          </Pressable>
        </View>
        {errors.acceptedTerms ? (
          <Text variant="caption" color="dangerText">
            {errors.acceptedTerms}
          </Text>
        ) : null}
      </View>

      <Button
        label="Register"
        loading={busy}
        leading={<Icon name="sparkles-outline" size={17} color="textOnPrimary" />}
        onPress={() => void submit()}
      />

      <View style={{ marginVertical: 4 }}>
        <AuthDivider label="Or continue with" />
      </View>

      <GoogleAuthButton
        label="Google"
        disabled={busy}
        onSuccess={go}
        onError={(msg) => setFormError(msg)}
      />
    </>
  );
}

export default function Register() {
  const router = useRouter();
  const returnTo = first(useLocalSearchParams<{ returnTo?: string }>().returnTo);

  return (
    <AuthScaffold
      title="Create Your Account"
      subtitle="Create your account to explore exciting Ethiopian destinations and adventures."
      footerPrompt="Already have an account?"
      footerActionLabel="Sign In"
      onFooterAction={() => router.replace({ pathname: '/(auth)/login', params: { returnTo } })}
    >
      <RegisterForm />
    </AuthScaffold>
  );
}
