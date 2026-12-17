import { useRouter } from 'expo-router';
import React from 'react';
import { ActivityIndicator, Image, Pressable, View } from 'react-native';
import appLogo from '../../assets/splash-icon.png';
import {
  Banner,
  Button,
  Card,
  Icon,
  RemoteImage,
  Screen,
  Text,
  type IconName,
} from '../../src/components';
import { USE_MOCK } from '../../src/config';
import { useDownloads } from '../../src/features/offline/hooks';
import { useAvatarPicker } from '../../src/features/profile/useAvatarPicker';
import { confirm } from '../../src/lib/alert';
import { useAuth } from '../../src/state/AuthProvider';
import { useTheme, useThemePreference, type ThemePreference } from '../../src/theme';

const APPEARANCE_OPTIONS: { key: ThemePreference; label: string; icon: IconName }[] = [
  { key: 'light', label: 'Light', icon: 'sunny-outline' },
  { key: 'dark', label: 'Dark', icon: 'moon-outline' },
  { key: 'system', label: 'System', icon: 'phone-portrait-outline' },
];

function AppearanceCard() {
  const t = useTheme();
  const { preference, setPreference } = useThemePreference();

  return (
    <View style={{ gap: t.spacing.sm }}>
      <Text variant="overline" color="textMuted">
        Appearance
      </Text>
      <Card style={{ gap: t.spacing.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.md }}>
          <View
            style={{
              width: 38,
              height: 38,
              borderRadius: t.radius.sm,
              backgroundColor: t.colors.primarySoft,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon
              name={t.mode === 'dark' ? 'moon-outline' : 'sunny-outline'}
              size={19}
              color="primary"
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text variant="bodyStrong">Theme mode</Text>
            <Text variant="caption" color="textMuted">
              {preference === 'light'
                ? 'Bright Misty Mint light theme'
                : preference === 'dark'
                  ? 'Deep forest dark theme'
                  : 'Matches your phone setting'}
            </Text>
          </View>
        </View>
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel="Theme mode"
          style={{
            flexDirection: 'row',
            gap: 6,
            padding: 4,
            borderRadius: t.radius.full,
            backgroundColor: t.colors.surfaceRaised,
            borderWidth: 1,
            borderColor: t.colors.border,
          }}
        >
          {APPEARANCE_OPTIONS.map((opt) => {
            const active = preference === opt.key;
            return (
              <Pressable
                key={opt.key}
                accessibilityRole="radio"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`${opt.label} mode`}
                onPress={() => setPreference(opt.key)}
                style={{
                  flex: 1,
                  minHeight: 38,
                  borderRadius: t.radius.full,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  backgroundColor: active ? t.colors.primary : 'transparent',
                }}
              >
                <Icon name={opt.icon} size={15} color={active ? 'textOnPrimary' : 'textMuted'} />
                <Text
                  variant="label"
                  style={{ color: active ? t.colors.textOnPrimary : t.colors.textMuted }}
                >
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Card>
    </View>
  );
}

function Row({
  icon,
  label,
  detail,
  onPress,
  danger,
}: {
  icon: IconName;
  label: string;
  detail?: string;
  onPress: () => void;
  danger?: boolean;
}) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 60,
        flexDirection: 'row',
        alignItems: 'center',
        gap: t.spacing.md,
        paddingHorizontal: t.spacing.lg,
        paddingVertical: t.spacing.sm,
        backgroundColor: pressed ? t.colors.surfaceRaised : 'transparent',
      })}
    >
      <View
        style={{
          width: 38,
          height: 38,
          borderRadius: t.radius.sm,
          backgroundColor: danger ? t.colors.dangerSoft : t.colors.primarySoft,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon name={icon} size={19} color={danger ? 'dangerText' : 'primary'} />
      </View>
      <View style={{ flex: 1 }}>
        <Text variant="bodyStrong" color={danger ? 'dangerText' : 'text'}>
          {label}
        </Text>
        {detail ? (
          <Text variant="caption" color="textMuted">
            {detail}
          </Text>
        ) : null}
      </View>
      <Icon name="chevron-forward" size={18} color="textMuted" />
    </Pressable>
  );
}
const Divider = () => {
  const t = useTheme();
  return <View style={{ height: 1, backgroundColor: t.colors.border, marginLeft: 66 }} />;
};

export default function Profile() {
  const t = useTheme();
  const router = useRouter();
  const { user, status, signOut } = useAuth();
  const downloads = useDownloads();
  const { uploading, openPhotoActions } = useAvatarPicker();

  if (status !== 'authed' || !user) {
    return (
      <Screen mintWash tabBarSpace>
        <View
          style={[
            {
              backgroundColor: t.colors.heroBg,
              borderRadius: t.radius.xl,
              padding: t.spacing.xl,
              gap: t.spacing.md,
            },
            t.mode === 'light' ? t.elevation.floating : null,
          ]}
        >
          <Image
            source={appLogo}
            accessibilityLabel="Nu Engobgn app logo"
            style={{
              width: 56,
              height: 56,
              borderRadius: 15,
              borderWidth: 1,
              borderColor: t.colors.glassDarkBorder,
            }}
          />
          <View style={{ gap: 4 }}>
            <Text variant="title" style={{ color: t.colors.heroText }}>
              Join Nu Engobgn
            </Text>
            <Text style={{ color: t.colors.heroTextMuted }}>
              Create an account to save places, plan itineraries, and request bookings with verified
              local partners.
            </Text>
          </View>
          <View style={{ gap: t.spacing.sm, paddingTop: t.spacing.xs }}>
            <Button label="Log in" onPress={() => router.push('/(auth)/login')} />
            <Button
              label="Create an account"
              variant="secondary"
              onPress={() => router.push('/(auth)/register')}
            />
          </View>
        </View>
        <AppearanceCard />
        <View style={{ gap: t.spacing.sm }}>
          <Text variant="overline" color="textMuted">
            Resources
          </Text>
          <Card style={{ padding: 0, overflow: 'hidden' }}>
            <Row
              icon="cloud-download-outline"
              label="Offline guides"
              detail={`${downloads.list.length} downloaded`}
              onPress={() => router.push('/settings/offline')}
            />
            <Divider />
            <Row
              icon="shield-checkmark-outline"
              label="Privacy and terms"
              onPress={() => router.push('/settings/privacy')}
            />
            {USE_MOCK && __DEV__ ? (
              <>
                <Divider />
                <Row
                  icon="construct-outline"
                  label="Developer tools"
                  detail="Mock mode only"
                  onPress={() => router.push('/settings/dev')}
                />
              </>
            ) : null}
          </Card>
        </View>
      </Screen>
    );
  }
  return (
    <Screen mintWash tabBarSpace>
      {/* Editorial Traveler Profile Card */}
      <View
        style={[
          {
            backgroundColor: t.colors.heroBg,
            borderRadius: t.radius.xl,
            padding: t.spacing.xl,
            flexDirection: 'row',
            gap: t.spacing.lg,
            alignItems: 'center',
          },
          t.mode === 'light' ? t.elevation.floating : null,
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            user.imageUrl ? 'Change or remove profile photo' : 'Add profile photo'
          }
          disabled={uploading}
          onPress={() => openPhotoActions(!!user.imageUrl)}
          style={{ position: 'relative' }}
        >
          {user.imageUrl ? (
            <RemoteImage
              uri={user.imageUrl}
              alt={user.name}
              style={{
                width: 66,
                height: 66,
                borderRadius: 33,
                borderWidth: 2,
                borderColor: t.colors.highlight,
              }}
            />
          ) : (
            <View
              style={{
                width: 66,
                height: 66,
                borderRadius: 33,
                backgroundColor: t.colors.heroSurface,
                borderWidth: 2,
                borderColor: t.colors.highlight,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text variant="title" style={{ color: t.colors.heroText }}>
                {user.name.trim().charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
          <View
            style={{
              position: 'absolute',
              right: -2,
              bottom: -2,
              width: 24,
              height: 24,
              borderRadius: 12,
              backgroundColor: t.colors.primary,
              borderWidth: 2,
              borderColor: t.colors.heroBg,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {uploading ? (
              <ActivityIndicator size="small" color={t.colors.textOnPrimary} />
            ) : (
              <Icon name="camera" size={12} color="textOnPrimary" />
            )}
          </View>
        </Pressable>
        <View style={{ flex: 1, gap: 4 }}>
          <Text variant="heading" numberOfLines={1} style={{ color: t.colors.heroText }}>
            {user.name}
          </Text>
          <Text variant="caption" numberOfLines={1} style={{ color: t.colors.heroTextMuted }}>
            {user.email}
          </Text>
          <View
            style={{
              alignSelf: 'flex-start',
              flexDirection: 'row',
              alignItems: 'center',
              gap: 5,
              marginTop: 2,
              backgroundColor: t.colors.heroSurface,
              paddingHorizontal: 10,
              paddingVertical: 3,
              borderRadius: t.radius.full,
            }}
          >
            <Icon
              name={user.emailVerified ? 'checkmark-circle' : 'alert-circle'}
              size={14}
              color={user.emailVerified ? 'highlight' : 'accent'}
            />
            <Text
              variant="caption"
              style={{ color: t.colors.heroText, fontSize: 11, lineHeight: 15 }}
            >
              {user.emailVerified ? 'Verified traveler' : 'Email not verified'}
            </Text>
          </View>
        </View>
      </View>

      {!user.emailVerified ? (
        <Banner
          kind="warning"
          message="Verify your email to write reviews and send booking requests."
          actionLabel="Verify now"
          onAction={() => router.push('/(auth)/verify-email')}
        />
      ) : null}

      <View style={{ gap: t.spacing.sm }}>
        <Text variant="overline" color="textMuted">
          Account & travel
        </Text>
        <Card style={{ padding: 0, overflow: 'hidden' }}>
          <Row
            icon="person-outline"
            label="Edit profile"
            onPress={() => router.push('/settings/edit-profile')}
          />
          <Divider />
          <Row
            icon="receipt-outline"
            label="My bookings"
            onPress={() => router.push('/bookings')}
          />
          <Divider />
          <Row
            icon="notifications-outline"
            label="Notifications"
            onPress={() => router.push('/notifications')}
          />
          <Divider />
          <Row
            icon="cloud-download-outline"
            label="Offline guides and downloads"
            detail={`${downloads.list.length} downloaded`}
            onPress={() => router.push('/settings/offline')}
          />
        </Card>
      </View>

      <AppearanceCard />

      <View style={{ gap: t.spacing.sm }}>
        <Text variant="overline" color="textMuted">
          Preferences & privacy
        </Text>
        <Card style={{ padding: 0, overflow: 'hidden' }}>
          <Row
            icon="settings-outline"
            label="Notification settings"
            onPress={() => router.push('/settings/notifications')}
          />
          <Divider />
          <Row
            icon="shield-checkmark-outline"
            label="Privacy and terms"
            onPress={() => router.push('/settings/privacy')}
          />
          {USE_MOCK && __DEV__ ? (
            <>
              <Divider />
              <Row
                icon="construct-outline"
                label="Developer tools"
                detail="Mock mode only"
                onPress={() => router.push('/settings/dev')}
              />
            </>
          ) : null}
        </Card>
      </View>

      <Card style={{ padding: 0, overflow: 'hidden' }}>
        <Row
          icon="trash-outline"
          label="Delete account"
          danger
          onPress={() => router.push('/settings/delete-account')}
        />
        <Divider />
        <Row
          icon="log-out-outline"
          label="Log out"
          onPress={() =>
            confirm({
              title: 'Log out?',
              message: 'Saved guides stay on this phone.',
              confirmLabel: 'Log out',
              onConfirm: () => void signOut(),
            })
          }
        />
      </Card>
    </Screen>
  );
}
