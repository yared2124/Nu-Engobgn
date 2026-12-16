import { registerSchema } from '@nu/shared';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { ApiError, errorMessage } from '../../src/api/client';
import { Banner, Button, Card, Icon, Screen, Text, TextField } from '../../src/components';
import { AuthDivider, GoogleAuthButton } from '../../src/features/auth/GoogleAuthButton';
import { first } from '../../src/lib/params';
import { useAuth } from '../../src/state/AuthProvider';
import { ThemeProvider, darkTheme, useTheme } from '../../src/theme';

function RegisterContent() {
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
    <Screen mintWash edges={['top', 'bottom', 'left', 'right']}>
      {router.canGoBack() ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() => router.back()}
          style={({ pressed }) => ({
            alignSelf: 'flex-start',
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: pressed ? t.colors.heroSurface : t.colors.glassDark,
            borderWidth: 1,
            borderColor: t.colors.glassDarkBorder,
            alignItems: 'center',
            justifyContent: 'center',
          })}
        >
          <Icon name="chevron-back" size={20} color="onMedia" />
        </Pressable>
      ) : null}

      <View
        style={[
          {
            backgroundColor: t.colors.heroBg,
            borderRadius: t.radius.xl,
            padding: t.spacing.xl,
            gap: t.spacing.xs,
            borderWidth: 1,
            borderColor: t.colors.glassDarkBorder,
          },
        ]}
      >
        <Text variant="overline" style={{ color: t.colors.heroTextMuted }}>Start your journey</Text>
        <Text variant="title" accessibilityRole="header" style={{ color: t.colors.heroText }}>Create your account</Text>
        <Text style={{ color: t.colors.heroTextMuted }}>Save favorite places, build private itineraries, and send booking requests across Ethiopia.</Text>
      </View>

      {formError ? <Banner kind="danger" message={formError} /> : null}

      <Card style={{ gap: t.spacing.md }}>
        <GoogleAuthButton
          disabled={busy}
          onSuccess={go}
          onError={(msg) => setFormError(msg)}
        />
        <Text variant="caption" color="textMuted" style={{ textAlign: 'center', fontSize: 11 }}>
          By continuing with Google, you agree to our Terms and Privacy Policy.
        </Text>
        <AuthDivider label="or register with email" />
        <TextField label="Full name" value={name} onChangeText={setName} error={errors.name} autoComplete="name" autoCapitalize="words" />
        <TextField label="Email" value={email} onChangeText={setEmail} error={errors.email} autoCapitalize="none" autoComplete="email" keyboardType="email-address" placeholder="you@example.com" />
        <TextField label="Password" value={password} onChangeText={setPassword} error={errors.password} passwordToggle hint="At least 10 characters." />
        <View style={{ gap: t.spacing.xs }}>
          <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: accepted }} accessibilityLabel="I agree to the Terms and Privacy Policy" onPress={() => setAccepted((a) => !a)} style={{ flexDirection: 'row', gap: t.spacing.md, alignItems: 'center', minHeight: 48 }}>
            <View style={{ width: 26, height: 26, borderRadius: 8, borderWidth: 2, borderColor: errors.acceptedTerms ? t.colors.danger : t.colors.primary, backgroundColor: accepted ? t.colors.primary : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
              {accepted ? <Icon name="checkmark" size={17} color="textOnPrimary" /> : null}
            </View>
            <Text style={{ flex: 1 }}>I agree to the Terms and Privacy Policy</Text>
          </Pressable>
          <Button label="Read the Terms and Privacy Policy" variant="ghost" fullWidth={false} onPress={() => router.push('/settings/privacy')} />
          {errors.acceptedTerms ? <Text variant="caption" color="dangerText">{errors.acceptedTerms}</Text> : null}
        </View>
        <Button label="Create account" loading={busy} onPress={() => void submit()} />
      </Card>

      <Button label="I already have an account" variant="ghost" onPress={() => router.replace({ pathname: '/(auth)/login', params: { returnTo } })} />
    </Screen>
  );
}

/** Registration always stays in Misty Forest dark mode even when the rest of the mobile app uses Light Mode. */
export default function Register() {
  return (
    <ThemeProvider preference="dark">
      <StatusBar style="light" />
      <Stack.Screen
        options={{
          headerShown: false,
          contentStyle: { backgroundColor: darkTheme.colors.background },
        }}
      />
      <RegisterContent />
    </ThemeProvider>
  );
}
