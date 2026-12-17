import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Switch, View } from 'react-native';
import { errorMessage } from '../../src/api/client';
import { Banner, Button, Card, Screen, Text } from '../../src/components';
import { OFFLINE_STORAGE_CAP_MB } from '../../src/config';
import { flatten, useFavorites } from '../../src/features/destinations';
import { StorageFullError } from '../../src/features/offline/offlineStore';
import { useDownloads } from '../../src/features/offline/hooks';
import { confirm } from '../../src/lib/alert';
import { formatDate } from '../../src/lib/dates';
import { useAuth } from '../../src/state/AuthProvider';
import { useIsOnline } from '../../src/state/NetworkProvider';
import { useSettings } from '../../src/state/SettingsProvider';
import { useTheme } from '../../src/theme';

export default function OfflineSettings() {
  const t = useTheme();
  const router = useRouter();
  const d = useDownloads();
  const { settings, update } = useSettings();
  const { status } = useAuth();
  const online = useIsOnline();
  const favorites = useFavorites();
  const [busy, setBusy] = useState(false);
  const usedMb = d.sizeMb;
  const pct = Math.min(100, (usedMb / OFFLINE_STORAGE_CAP_MB) * 100);

  async function downloadAllSaved() {
    if (!online) return Alert.alert('You are offline', 'Connect to download your saved places.');
    setBusy(true);
    try {
      for (const f of flatten(favorites.data)) if (!d.isDownloaded(f.id)) await d.download(f.id);
    } catch (e) {
      Alert.alert(
        e instanceof StorageFullError ? 'Storage is full' : 'Could not download everything',
        errorMessage(e, (e as Error).message),
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <Screen>
      <Card style={{ gap: t.spacing.sm }}>
        <Text variant="heading">Storage</Text>
        <Text color="textMuted">
          {usedMb < 0.1 ? 'Less than 0.1 MB' : `${usedMb.toFixed(1)} MB`} used of{' '}
          {OFFLINE_STORAGE_CAP_MB} MB for guide text. Photos are cached separately by your phone.
        </Text>
        <View
          accessible
          accessibilityLabel={`${pct.toFixed(0)} percent of offline storage used`}
          style={{
            height: 10,
            borderRadius: 5,
            backgroundColor: t.colors.primarySoft,
            overflow: 'hidden',
          }}
        >
          <View
            style={{ width: `${Math.max(2, pct)}%`, height: 10, backgroundColor: t.colors.primary }}
          />
        </View>
      </Card>
      <Card style={{ gap: t.spacing.lg }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.md }}>
          <View style={{ flex: 1 }}>
            <Text variant="subheading">Download all saved places</Text>
            <Text variant="caption" color="textMuted">
              Automatically keep guides for places you save.
            </Text>
          </View>
          <Switch
            accessibilityLabel="Download all saved places"
            value={settings.downloadAllSaved}
            onValueChange={(v) => {
              update({ downloadAllSaved: v });
              if (v && status === 'authed') void downloadAllSaved();
            }}
            trackColor={{ true: t.colors.primary }}
          />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.md }}>
          <View style={{ flex: 1 }}>
            <Text variant="subheading">Refresh on mobile data</Text>
            <Text variant="caption" color="textMuted">
              By default guides refresh on Wi-Fi only.
            </Text>
          </View>
          <Switch
            accessibilityLabel="Refresh guides on mobile data"
            value={settings.refreshOnMobileData}
            onValueChange={(v) => update({ refreshOnMobileData: v })}
            trackColor={{ true: t.colors.primary }}
          />
        </View>
        {status === 'authed' ? (
          <Button
            label="Download my saved places now"
            variant="secondary"
            loading={busy}
            onPress={() => void downloadAllSaved()}
          />
        ) : null}
      </Card>
      <Text variant="heading" accessibilityRole="header">
        Downloaded guides ({d.list.length})
      </Text>
      {d.list.length === 0 ? (
        <Banner
          kind="info"
          message="Nothing downloaded yet. Open a destination and tap Download for offline."
          actionLabel="Explore places"
          onAction={() => router.push('/(tabs)/explore')}
        />
      ) : null}
      {d.list.map((g) => (
        <Card
          key={g.destination.id}
          style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.md }}
        >
          <View style={{ flex: 1 }}>
            <Text
              variant="subheading"
              onPress={() =>
                router.push({ pathname: '/destination/[id]', params: { id: g.destination.id } })
              }
            >
              {g.destination.name}
            </Text>
            <Text variant="caption" color="textMuted">
              Saved {formatDate(g.savedAt)}
            </Text>
          </View>
          <Button
            label="Remove"
            variant="ghost"
            fullWidth={false}
            onPress={() => void d.remove(g.destination.id)}
          />
        </Card>
      ))}
      {d.list.length > 0 ? (
        <Button
          label="Remove all downloads"
          variant="danger"
          onPress={() =>
            confirm({
              title: 'Remove all downloads?',
              message: 'You can download guides again later.',
              confirmLabel: 'Remove all',
              destructive: true,
              onConfirm: () => void d.removeAll(),
            })
          }
        />
      ) : null}
    </Screen>
  );
}
