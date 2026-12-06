import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, View } from 'react-native';
import { Banner, Button, Card, Icon, Screen, Text, type IconName } from '../../src/components';
import { USE_MOCK } from '../../src/config';
import { useDownloads } from '../../src/features/offline/hooks';
import { confirm } from '../../src/lib/alert';
import { useAuth } from '../../src/state/AuthProvider';
import { useTheme } from '../../src/theme';

function Row({ icon, label, detail, onPress, danger }: { icon: IconName; label: string; detail?: string; onPress: () => void; danger?: boolean }) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => ({ minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: t.spacing.md, paddingHorizontal: t.spacing.lg, backgroundColor: pressed ? t.colors.primarySoft : 'transparent' })}>
      <Icon name={icon} size={22} color={danger ? 'dangerText' : 'primary'} />
      <View style={{ flex: 1 }}>
        <Text color={danger ? 'dangerText' : 'text'}>{label}</Text>
        {detail ? <Text variant="caption" color="textMuted">{detail}</Text> : null}
      </View>
      <Icon name="chevron-forward" size={18} color="textMuted" />
    </Pressable>
  );
}
const Divider = () => { const t = useTheme(); return <View style={{ height: 1, backgroundColor: t.colors.border, marginLeft: 56 }} />; };

export default function Profile() {
  const t = useTheme();
  const router = useRouter();
  const { user, status, signOut } = useAuth();
  const downloads = useDownloads();

  if (status !== 'authed' || !user) {
    return (
      <Screen>
        <Card style={{ gap: t.spacing.md }}>
          <Text variant="heading">Join Nu Engobgn</Text>
          <Text color="textMuted">Create an account to save places, plan trips and request bookings.</Text>
          <Button label="Log in" onPress={() => router.push('/(auth)/login')} />
          <Button label="Create an account" variant="secondary" onPress={() => router.push('/(auth)/register')} />
        </Card>
        <Card style={{ padding: 0, overflow: 'hidden' }}>
          <Row icon="cloud-download-outline" label="Offline guides" detail={`${downloads.list.length} downloaded`} onPress={() => router.push('/settings/offline')} />
          <Divider />
          <Row icon="shield-checkmark-outline" label="Privacy and terms" onPress={() => router.push('/settings/privacy')} />
          {USE_MOCK && __DEV__ ? (<><Divider /><Row icon="construct-outline" label="Developer tools" detail="Mock mode only" onPress={() => router.push('/settings/dev')} /></>) : null}
        </Card>
      </Screen>
    );
  }
  return (
    <Screen>
      <Card style={{ flexDirection: 'row', gap: t.spacing.lg, alignItems: 'center' }}>
        <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: t.colors.primary, alignItems: 'center', justifyContent: 'center' }}>
          <Text variant="title" style={{ color: t.colors.textOnPrimary }}>{user.name.trim().charAt(0).toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text variant="heading" numberOfLines={1}>{user.name}</Text>
          <Text variant="caption" color="textMuted" numberOfLines={1}>{user.email}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
            <Icon name={user.emailVerified ? 'checkmark-circle' : 'alert-circle'} size={16} color={user.emailVerified ? 'primary' : 'accentText'} />
            <Text variant="caption" color={user.emailVerified ? 'primary' : 'accentText'}>{user.emailVerified ? 'Email verified' : 'Email not verified'}</Text>
          </View>
        </View>
      </Card>
      {!user.emailVerified ? <Banner kind="warning" message="Verify your email to write reviews and send booking requests." actionLabel="Verify now" onAction={() => router.push('/(auth)/verify-email')} /> : null}
      <Card style={{ padding: 0, overflow: 'hidden' }}>
        <Row icon="person-outline" label="Edit profile" onPress={() => router.push('/settings/edit-profile')} />
        <Divider />
        <Row icon="receipt-outline" label="My bookings" onPress={() => router.push('/bookings')} />
        <Divider />
        <Row icon="notifications-outline" label="Notifications" onPress={() => router.push('/notifications')} />
        <Divider />
        <Row icon="cloud-download-outline" label="Offline guides and downloads" detail={`${downloads.list.length} downloaded`} onPress={() => router.push('/settings/offline')} />
        <Divider />
        <Row icon="settings-outline" label="Notification settings" onPress={() => router.push('/settings/notifications')} />
        <Divider />
        <Row icon="shield-checkmark-outline" label="Privacy and terms" onPress={() => router.push('/settings/privacy')} />
        {USE_MOCK && __DEV__ ? (<><Divider /><Row icon="construct-outline" label="Developer tools" detail="Mock mode only" onPress={() => router.push('/settings/dev')} /></>) : null}
      </Card>
      <Card style={{ padding: 0, overflow: 'hidden' }}>
        <Row icon="trash-outline" label="Delete account" danger onPress={() => router.push('/settings/delete-account')} />
        <Divider />
        <Row icon="log-out-outline" label="Log out" onPress={() => confirm({ title: 'Log out?', message: 'Saved guides stay on this phone.', confirmLabel: 'Log out', onConfirm: () => void signOut() })} />
      </Card>
    </Screen>
  );
}
