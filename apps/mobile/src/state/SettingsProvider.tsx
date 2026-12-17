import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export type ThemePreference = 'light' | 'dark' | 'system';

/** Non-sensitive preferences only (SRS 12.2). */
export interface Settings {
  downloadAllSaved: boolean; // R-5
  refreshOnMobileData: boolean; // FR-OFF-06: default Wi-Fi only
  themeMode: ThemePreference; // Mobile appearance preference; defaults to bright Misty Mint light mode
}

const DEFAULTS: Settings = {
  downloadAllSaved: false,
  refreshOnMobileData: false,
  themeMode: 'dark',
};
const KEY = 'nu.settings.v1';

const Ctx = createContext<{
  settings: Settings;
  update: (p: Partial<Settings>) => void;
  ready: boolean;
}>({
  settings: DEFAULTS,
  update: () => {},
  ready: false,
});

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState(DEFAULTS);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => raw && setSettings({ ...DEFAULTS, ...(JSON.parse(raw) as Partial<Settings>) }))
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  const update = useCallback((p: Partial<Settings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...p };
      AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const value = useMemo(() => ({ settings, update, ready }), [settings, update, ready]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useSettings = () => useContext(Ctx);
