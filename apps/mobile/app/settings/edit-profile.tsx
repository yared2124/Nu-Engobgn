import { LIMITS, phoneE164 } from '@nu/shared';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, View } from 'react-native';
import { ApiError, errorMessage } from '../../src/api/client';
import { api } from '../../src/api/endpoints';
import {
  Banner,
  Button,
  Card,
  Icon,
  RemoteImage,
  Screen,
  Text,
  TextField,
} from '../../src/components';
import { useAvatarPicker } from '../../src/features/profile/useAvatarPicker';
import { useAuth } from '../../src/state/AuthProvider';
import { useTheme } from '../../src/theme';

export default function EditProfile() {
  const t = useTheme();
  const router = useRouter();
  const { user, setUser } = useAuth();
  const { uploading, avatarError, pickAndUpload, removeAvatar } = useAvatarPicker();
  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [newEmail, setNewEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailBusy, setEmailBusy] = useState(false);
  if (!user)
    return (
      <Screen>
        <Banner kind="warning" message="Log in to edit your profile." />
      </Screen>
    );

  const initial = user.name.trim().charAt(0).toUpperCase() || 'U';

  async function save() {
    setFormError(null);
    const e: Record<string, string> = {};
    if (!name.trim()) e.name = 'Enter your name';
    if (name.length > LIMITS.NAME_MAX) e.name = 'Name is too long';
    if (phone.trim() && !phoneE164.safeParse(phone.trim()).success)
      e.phone = 'Use an Ethiopian number like +251911234567';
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
      {avatarError ? <Banner kind="danger" message={avatarError} /> : null}

      <Card style={{ gap: t.spacing.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.lg }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={user.imageUrl ? 'Change profile photo' : 'Add profile photo'}
            disabled={uploading}
            onPress={() => void pickAndUpload()}
            style={{ position: 'relative' }}
          >
            {user.imageUrl ? (
              <RemoteImage
                uri={user.imageUrl}
                alt={user.name}
                style={{
                  width: 76,
                  height: 76,
                  borderRadius: 38,
                  borderWidth: 2,
                  borderColor: t.colors.primary,
                }}
              />
            ) : (
              <View
                style={{
                  width: 76,
                  height: 76,
                  borderRadius: 38,
                  backgroundColor: t.colors.primarySoft,
                  borderWidth: 2,
                  borderColor: t.colors.primary,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text variant="title" style={{ color: t.colors.primaryOnSoft }}>
                  {initial}
                </Text>
              </View>
            )}
            <View
              style={{
                position: 'absolute',
                right: -2,
                bottom: -2,
                width: 28,
                height: 28,
                borderRadius: 14,
                backgroundColor: t.colors.primary,
                borderWidth: 2,
                borderColor: t.colors.surface,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {uploading ? (
                <ActivityIndicator size="small" color={t.colors.textOnPrimary} />
              ) : (
                <Icon name="camera" size={14} color="textOnPrimary" />
              )}
            </View>
          </Pressable>

          <View style={{ flex: 1, gap: 4 }}>
            <Text variant="subheading">Profile photo</Text>
            <Text variant="caption" color="textMuted">
              JPG, PNG, or WebP · Max {Math.round(LIMITS.IMAGE_MAX_BYTES / (1024 * 1024))} MB
            </Text>
            <View
              style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.sm, marginTop: 4 }}
            >
              <Button
                label={user.imageUrl ? 'Change photo' : 'Upload photo'}
                variant="secondary"
                fullWidth={false}
                loading={uploading}
                onPress={() => void pickAndUpload()}
              />
              {user.imageUrl ? (
                <Button
                  label="Remove"
                  variant="ghost"
                  fullWidth={false}
                  disabled={uploading}
                  onPress={() => void removeAvatar()}
                />
              ) : null}
            </View>
          </View>
        </View>
      </Card>

      <TextField
        label="Full name"
        value={name}
        onChangeText={setName}
        error={errors.name}
        autoComplete="name"
      />
      <TextField
        label="Phone (optional)"
        value={phone}
        onChangeText={setPhone}
        error={errors.phone}
        keyboardType="phone-pad"
        placeholder="+251911234567"
        hint="Used to prefill booking requests."
      />
      <Button label="Save profile" loading={busy} onPress={() => void save()} />
      <Card style={{ gap: 12 }}>
        <Text variant="heading">Change email</Text>
        <Text color="textMuted">
          Current: {user.email}. We will send a code to the new address; it takes effect after you
          verify it.
        </Text>
        <TextField
          label="New email"
          value={newEmail}
          onChangeText={setNewEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />
        <TextField
          label="Your password"
          value={password}
          onChangeText={setPassword}
          passwordToggle
        />
        <Button
          label="Send verification code"
          variant="secondary"
          loading={emailBusy}
          disabled={!newEmail || !password}
          onPress={() => void changeEmail()}
        />
      </Card>
    </Screen>
  );
}
