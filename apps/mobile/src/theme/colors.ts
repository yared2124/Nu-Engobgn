/**
 * Colour tokens. Brand colours come from the approved design sheet:
 *   green #0F723A (primary), orange #E05320 (accent), amber #F5A623 (highlight).
 * Orange and amber fail WCAG AA as small text on white, so they are used for icons, badges and large
 * display text only; text uses the darker `accentText` / `warningText` variants (DS-02).
 */
export const palette = {
  green: { 50: '#E9F4ED', 100: '#CFE7D8', 500: '#0F723A', 600: '#0C5F31', 700: '#094B27', 300: '#4FB27A' },
  orange: { 50: '#FDEBE3', 500: '#E05320', 700: '#A93A12', 300: '#F08A62' },
  amber: { 50: '#FEF3DC', 500: '#F5A623', 800: '#5A3A00', 300: '#F8C45F' },
  navy: { 50: '#E6ECF4', 700: '#1A365D', 300: '#8FA6C6' },
  red: { 50: '#FBE5DF', 700: '#9C2B0E', 400: '#F2866A' },
  gray: {
    0: '#FFFFFF',
    50: '#F6F8F6',
    100: '#EDF1EE',
    200: '#DCE3DE',
    400: '#8A9A91',
    600: '#4B5B52',
    900: '#14201A',
  },
  dark: { bg: '#0E1512', surface: '#16211B', raised: '#1D2A23', border: '#2B3B32', text: '#EAF1EC', textMuted: '#A5B5AB' },
} as const;

export interface ColorTokens {
  background: string;
  surface: string;
  surfaceRaised: string;
  border: string;
  text: string;
  textMuted: string;
  textOnPrimary: string;
  primary: string;
  primaryPressed: string;
  primarySoft: string;
  primaryOnSoft: string;
  accent: string; // icons, decorative
  accentText: string; // text-safe orange
  accentSoft: string;
  highlight: string; // amber fills, always paired with highlightText
  highlightText: string;
  danger: string;
  dangerSoft: string;
  dangerText: string;
  link: string;
  overlay: string;
  focusRing: string;
  status: Record<'PENDING' | 'CONFIRMED' | 'REJECTED' | 'CANCELLED' | 'EXPIRED' | 'COMPLETED', { bg: string; fg: string }>;
}

export const lightColors: ColorTokens = {
  background: palette.gray[50],
  surface: palette.gray[0],
  surfaceRaised: palette.gray[0],
  border: palette.gray[200],
  text: palette.gray[900],
  textMuted: palette.gray[600],
  textOnPrimary: palette.gray[0],
  primary: palette.green[500],
  primaryPressed: palette.green[700],
  primarySoft: palette.green[50],
  primaryOnSoft: palette.green[700],
  accent: palette.orange[500],
  accentText: palette.orange[700],
  accentSoft: palette.orange[50],
  highlight: palette.amber[500],
  highlightText: palette.amber[800],
  danger: palette.red[700],
  dangerSoft: palette.red[50],
  dangerText: palette.red[700],
  link: palette.green[500],
  overlay: 'rgba(20,32,26,0.5)',
  focusRing: palette.navy[700],
  status: {
    PENDING: { bg: palette.amber[50], fg: palette.amber[800] },
    CONFIRMED: { bg: palette.green[50], fg: palette.green[700] },
    REJECTED: { bg: palette.red[50], fg: palette.red[700] },
    CANCELLED: { bg: palette.gray[100], fg: palette.gray[600] },
    EXPIRED: { bg: palette.gray[100], fg: palette.gray[600] },
    COMPLETED: { bg: palette.navy[50], fg: palette.navy[700] },
  },
};

export const darkColors: ColorTokens = {
  background: palette.dark.bg,
  surface: palette.dark.surface,
  surfaceRaised: palette.dark.raised,
  border: palette.dark.border,
  text: palette.dark.text,
  textMuted: palette.dark.textMuted,
  textOnPrimary: palette.dark.bg,
  primary: palette.green[300],
  primaryPressed: '#6CC693',
  primarySoft: '#16301F',
  primaryOnSoft: '#9FDDB9',
  accent: palette.orange[300],
  accentText: palette.orange[300],
  accentSoft: '#3A1F13',
  highlight: palette.amber[300],
  highlightText: '#2B1B00',
  danger: palette.red[400],
  dangerSoft: '#3A1912',
  dangerText: palette.red[400],
  link: palette.green[300],
  overlay: 'rgba(0,0,0,0.6)',
  focusRing: palette.navy[300],
  status: {
    PENDING: { bg: '#3A2A08', fg: palette.amber[300] },
    CONFIRMED: { bg: '#16301F', fg: '#9FDDB9' },
    REJECTED: { bg: '#3A1912', fg: palette.red[400] },
    CANCELLED: { bg: palette.dark.raised, fg: palette.dark.textMuted },
    EXPIRED: { bg: palette.dark.raised, fg: palette.dark.textMuted },
    COMPLETED: { bg: '#18263A', fg: palette.navy[300] },
  },
};
