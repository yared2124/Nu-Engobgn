/**
 * Admin Design System colour tokens — "Editorial Slate Pine & Soft Pastel".
 * Inspired by luxury hospitality dashboards: airy alabaster sidebar, crisp white cards,
 * deep slate-pine primary accents, and tactile mint/sky/blush/butter pastel data tones.
 */
export const palette = {
  // Primary Slate Pine (replaces loud emerald for CTAs, active nav pills, featured badges)
  pine: {
    50: '#EEF3F3',
    100: '#DCE6E6',
    300: '#8DA3A5',
    500: '#1F3537',
    600: '#192C2E',
    700: '#132224',
  },
  // Deep Slate for tabs, badges, and dark code surfaces
  navy: {
    50: '#EEF3F3',
    300: '#8FA5A8',
    700: '#1F3537',
    800: '#162729',
    900: '#0F1B1D',
  },
  // Soft Pastel Mint (Confirmed, Published, Positive capacity)
  mint: {
    50: '#E8F9EC',
    100: '#D2F4DA',
    300: '#B4F0C0',
    500: '#279B52',
    700: '#196F3A',
  },
  // Soft Pastel Sky (Completed, Active chart highlight, Verified)
  sky: {
    50: '#E7F5FA',
    100: '#CFEBF5',
    300: '#B9E3F0',
    500: '#2E89A8',
    700: '#1B617A',
  },
  // Soft Pastel Blush / Terracotta Rose (Featured metrics, Warning accent)
  blush: {
    50: '#FCECF3',
    100: '#F9D8E7',
    300: '#F4B6D0',
    500: '#D95B82',
    700: '#A33358',
  },
  // Soft Butter Gold (Pending review, Drafts)
  amber: {
    50: '#FEF7D6',
    300: '#F7DF84',
    500: '#D4A017',
    800: '#785B06',
  },
  // Crisp Coral Red (SLA breach badges, Rejected, Destructive actions)
  red: {
    50: '#FDECEC',
    400: '#F27D80',
    500: '#E5484D',
    700: '#B8292F',
  },
  // Neutral Alabaster & Cool Slate Grays
  gray: {
    0: '#FFFFFF',
    50: '#F7F8F8',
    100: '#F1F3F3',
    200: '#E8ECEC',
    400: '#8C9799',
    600: '#5D6A6D',
    900: '#172122',
  },
} as const;

export const colors = {
  sidebar: palette.gray[50],
  sidebarHover: palette.gray[100],
  sidebarActive: palette.pine[500],
  background: palette.gray[0],
  surface: palette.gray[0],
  subtle: palette.gray[100],
  border: palette.gray[200],
  text: palette.gray[900],
  textMuted: palette.gray[600],
  primary: palette.pine[500],
  primaryPressed: palette.pine[700],
  primarySoft: palette.pine[50],
  primaryOnSoft: palette.pine[700],
  mint: palette.mint[300],
  mintStrong: palette.mint[500],
  mintSoft: palette.mint[50],
  mintText: palette.mint[700],
  sky: palette.sky[300],
  skyStrong: palette.sky[500],
  skySoft: palette.sky[50],
  skyText: palette.sky[700],
  blush: palette.blush[300],
  blushStrong: palette.blush[500],
  blushSoft: palette.blush[50],
  blushText: palette.blush[700],
  accent: palette.red[500],
  accentText: palette.red[700],
  accentSoft: palette.red[50],
  highlight: palette.amber[500],
  highlightText: palette.amber[800],
  highlightSoft: palette.amber[50],
  danger: palette.red[700],
  dangerSoft: palette.red[50],
  navy: palette.navy[700],
  navySoft: palette.navy[50],
} as const;
