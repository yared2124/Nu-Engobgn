import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import { darkTheme, lightTheme, type Theme } from './themes';

export type ThemePreference = 'light' | 'dark' | 'system';

interface ThemeContextValue {
  theme: Theme;
  preference: ThemePreference;
  setPreference: (next: ThemePreference) => void;
  toggleMode: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: darkTheme,
  preference: 'dark',
  setPreference: () => {},
  toggleMode: () => {},
});

export function resolveThemeMode(
  preference: ThemePreference,
  systemScheme: 'light' | 'dark' | null | undefined,
): 'light' | 'dark' {
  if (preference === 'light' || preference === 'dark') return preference;
  return systemScheme === 'dark' ? 'dark' : 'light';
}

/**
 * Provides the active mobile theme. Defaults to Dark Mode when the app opens,
 * and supports controlled persistence via preference / onPreferenceChange props.
 */
export function ThemeProvider({
  children,
  preference: controlledPreference,
  onPreferenceChange,
}: {
  children: React.ReactNode;
  preference?: ThemePreference;
  onPreferenceChange?: (next: ThemePreference) => void;
}) {
  const systemScheme = useColorScheme();
  const [localPreference, setLocalPreference] = useState<ThemePreference>('dark');
  const preference = controlledPreference ?? localPreference;
  const resolvedMode = resolveThemeMode(preference, systemScheme);
  const theme = useMemo(() => (resolvedMode === 'dark' ? darkTheme : lightTheme), [resolvedMode]);

  const setPreference = useCallback(
    (next: ThemePreference) => {
      if (onPreferenceChange) {
        onPreferenceChange(next);
      } else {
        setLocalPreference(next);
      }
    },
    [onPreferenceChange],
  );

  const toggleMode = useCallback(() => {
    setPreference(resolvedMode === 'dark' ? 'light' : 'dark');
  }, [resolvedMode, setPreference]);

  const value = useMemo<ThemeContextValue>(
    () => ({ theme, preference, setPreference, toggleMode }),
    [theme, preference, setPreference, toggleMode],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = (): Theme => useContext(ThemeContext).theme;

export function useThemePreference() {
  const { theme, preference, setPreference, toggleMode } = useContext(ThemeContext);
  return {
    preference,
    mode: theme.mode,
    setPreference,
    toggleMode,
  };
}
