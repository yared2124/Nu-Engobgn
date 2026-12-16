import { resolveThemeMode } from './ThemeProvider';

describe('resolveThemeMode', () => {
  it('forces light mode when preference is light even if system is dark', () => {
    expect(resolveThemeMode('light', 'dark')).toBe('light');
    expect(resolveThemeMode('light', 'light')).toBe('light');
  });

  it('forces dark mode when preference is dark even if system is light', () => {
    expect(resolveThemeMode('dark', 'light')).toBe('dark');
    expect(resolveThemeMode('dark', 'dark')).toBe('dark');
  });

  it('follows system color scheme when preference is system', () => {
    expect(resolveThemeMode('system', 'dark')).toBe('dark');
    expect(resolveThemeMode('system', 'light')).toBe('light');
    expect(resolveThemeMode('system', null)).toBe('light');
    expect(resolveThemeMode('system', undefined)).toBe('light');
  });
});
