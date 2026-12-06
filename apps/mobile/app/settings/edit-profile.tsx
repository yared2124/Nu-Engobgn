import { LIMITS, phoneE164 } from '@nu/shared';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert } from 'react-native';
import { ApiError, errorMessage } from '../../src/api/client';
import { api } from '../../src/api/endpoints';
import { Banner, Button, Card, Screen, Text, TextField } from '../../src/components';
import { useAuth } from '../../src/state/AuthProvider';

export default function EditProfile() {
  const router = useRouter();
  const { user, setUser } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [newEmail, setNewEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailBusy, setEmailBusy] = useState(false);
  if (!user) return <Screen><Banner kind="warning" message="Log in to edit your profile." /></Screen>;

  async function save() {
    setFormError(null);
    const e: Record<string, string> = {};
    if (!name.trim()) e.name = 'Enter your name';
    if (name.length > LIMITS.NAME_MAX) e.name = 'Name is too long';
    if (phone.trim() && !phoneE164.safeParse(phone.trim()).success) e.phone = 'Use an Ethiopian number like +251911234567';
    if (Object.keys(e).length) return setErrors(e);
    setErrors({});
    setBusy(true);
    try {
      setUser(await api.users.updateMe({ name: name.trim(), phone: phone.trim() || null }));
      Alert.alert('Profile saved');
      router.back();
    } catch (err) {
      if (err instanceof ApiError) setErrors(err.fieldErrors());
      setFormError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  async function changeEmail() {
    setEmailBusy(true);
    try {
      setUser(await api.users.changeEmail({ newEmail: newEmail.trim().toLowerCase(), password }));
      router.push('/(auth)/verify-email');
    } catch (err) {
      Alert.alert('Could not change email', errorMessage(err));
    } finally {
      setEmailBusy(false);
    }
  }
  return (
    <Screen>
      {formError ? <Banner kind="danger" message={formError} /> : null}
      <TextField label="Full name" value={name} onChangeText={setName} error={errors.name} autoComplete="name" />
      <TextField label="Phone (optional)" value={phone} onChangeText={setPhone} error={errors.phone} keyboardType="phone-pad" placeholder="+251911234567" hint="Used to prefill booking requests." />
      <Button label="Save profile" loading={busy} onPress={() => void save()} />
      <Card style={{ gap: 12 }}>
        <Text variant="heading">Change email</Text>
        <Text color="textMuted">Current: {user.email}. We will send a code to the new address; it takes effect after you verify it.</Text>
        <TextField label="New email" value={newEmail} onChangeText={setNewEmail} autoCapitalize="none" keyboardType="email-address" />
        <TextField label="Your password" value={password} onChangeText={setPassword} passwordToggle />
        <Button label="Send verification code" variant="secondary" loading={emailBusy} disabled={!newEmail || !password} onPress={() => void changeEmail()} />
      </Card>
    </Screen>
  );
}
