import { loginSchema } from '@nu/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { ApiError, errorMessage } from '../../src/api/client';
import { Banner, Button, Icon, Text, TextField } from '../../src/components';
import { API_URL, IS_LOCAL_API, USE_MOCK } from '../../src/config';
import { DEMO_ACCOUNTS } from '../../src/data/seed';
import { AuthScaffold } from '../../src/features/auth/AuthScaffold';
import { AuthDivider, GoogleAuthButton } from '../../src/features/auth/GoogleAuthButton';
import { first } from '../../src/lib/params';
import { useAuth } from '../../src/state/AuthProvider';
import { useTheme } from '../../src/theme';

function LoginForm() {
  const t = useTheme();
  const router = useRouter();
  const { signIn } = useAuth();
  const returnTo = first(useLocalSearchParams<{ returnTo?: string }>().returnTo);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showDemo, setShowDemo] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const go = () => (returnTo ? router.replace(returnTo as never) : router.replace('/(tabs)'));
  const fieldStyle = { borderRadius: t.radius.md };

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
    <>
      {formError ? <Banner kind="danger" message={formError} /> : null}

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
        autoComplete="password"
        placeholder="Enter your password"
        onSubmitEditing={() => void submit()}
        style={fieldStyle}
      />

      {/* Remember me + Forgot Password inline row */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginTop: -2,
        }}
      >
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: rememberMe }}
          accessibilityLabel="Remember me"
          onPress={() => setRememberMe((v) => !v)}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 40 }}
        >
          <View
            style={{
              width: 20,
              height: 20,
              borderRadius: 6,
              borderWidth: 1.5,
              borderColor: rememberMe ? t.colors.primary : t.colors.border,
              backgroundColor: rememberMe ? t.colors.primary : 'transparent',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {rememberMe ? <Icon name="checkmark" size={14} color="textOnPrimary" /> : null}
          </View>
          <Text variant="caption" color="textMuted" style={{ fontSize: 13 }}>
            Remember me
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Forgot Password?"
          onPress={() => router.push('/(auth)/forgot-password')}
          hitSlop={8}
        >
          <Text variant="caption" color="text" style={{ fontSize: 13 }}>
            Forgot Password?
          </Text>
        </Pressable>
      </View>

      <Button
        label="Sign in"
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

      {USE_MOCK || IS_LOCAL_API ? (
        <View style={{ gap: t.spacing.sm, marginTop: 4 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Toggle demo accounts"
            onPress={() => setShowDemo((v) => !v)}
            style={{ alignSelf: 'center', paddingVertical: 4 }}
          >
            <Text variant="caption" color="primary" style={{ fontSize: 12 }}>
              {showDemo ? 'Hide demo accounts' : 'Use a demo account'}
            </Text>
          </Pressable>
          {showDemo ? (
            <Banner
              kind="info"
              title={USE_MOCK ? 'Mock mode: demo accounts' : 'Local server: demo accounts'}
              message={`Verified: ${DEMO_ACCOUNTS.verified.email}\nNot verified: ${DEMO_ACCOUNTS.unverified.email}\nPassword: ${DEMO_ACCOUNTS.verified.password}${USE_MOCK ? '' : `\nAPI: ${API_URL}`}`}
              actionLabel="Sign in with verified demo"
              onAction={() => void submit(DEMO_ACCOUNTS.verified)}
            />
          ) : null}
        </View>
      ) : null}
    </>
  );
}

export default function Login() {
  const router = useRouter();
  const returnTo = first(useLocalSearchParams<{ returnTo?: string }>().returnTo);

  return (
    <AuthScaffold
      title="Welcome Back!"
      subtitle="Sign in to access smart, personalized travel plans made for you."
      footerPrompt="Don't have an account?"
      footerActionLabel="Sign up"
      onFooterAction={() => router.push({ pathname: '/(auth)/register', params: { returnTo } })}
    >
      <LoginForm />
    </AuthScaffold>
  );
}
