import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useNetwork } from '../../state/NetworkProvider';
import { useSettings } from '../../state/SettingsProvider';
import {
  readAll,
  refreshAll,
  removeAllGuides,
  removeGuide,
  saveGuide,
  sizeBytes,
  subscribeOffline,
  type SavedGuide,
} from './offlineStore';

export function useDownloads() {
  const [guides, setGuides] = useState<Record<string, SavedGuide>>({});
  const [loaded, setLoaded] = useState(false);
  const load = useCallback(async () => {
    setGuides(await readAll());
    setLoaded(true);
  }, []);
  useEffect(() => {
    void load();
    return subscribeOffline(() => void load());
  }, [load]);

  return {
    loaded,
    guides,
    list: Object.values(guides).sort((a, b) => b.savedAt.localeCompare(a.savedAt)),
    isDownloaded: (id: string) => !!guides[id],
    get: (id: string) => guides[id] ?? null,
    download: saveGuide,
    remove: removeGuide,
    removeAll: removeAllGuides,
    sizeMb: sizeBytes(guides) / (1024 * 1024),
  };
}

/** Refreshes downloaded guides when the app opens or returns to the foreground, on Wi-Fi unless the user allows mobile data. */
export function useOfflineAutoRefresh() {
  const { isOnline, isWifi } = useNetwork();
  const { settings } = useSettings();
  const allowed = isOnline && (isWifi || settings.refreshOnMobileData);
  useEffect(() => {
    if (!allowed) return;
    void refreshAll();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && void refreshAll());
    return () => sub.remove();
  }, [allowed]);
}
