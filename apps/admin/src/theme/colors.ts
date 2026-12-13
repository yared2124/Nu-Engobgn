/**
 * Admin Design System colour tokens — "Misty Forest & Lush Emerald".
 * Mirrors apps/mobile/src/theme/colors.ts with a deep misty pine sidebar shell.
 */
export const palette = {
  green: { 50: '#E6F7E9', 100: '#CBEFD2', 300: '#3BE04B', 500: '#0E8416', 600: '#0C7413', 700: '#0A6510' },
  orange: { 50: '#FDECEC', 300: '#F46B68', 500: '#E53935', 700: '#C62828' },
  amber: { 50: '#FEF6DC', 300: '#F8CB46', 500: '#F5B400', 800: '#4A3300' },
  navy: { 50: '#E6F2EB', 300: '#8AB89B', 700: '#12261A', 800: '#0E1F15', 900: '#0A170F' },
  red: { 50: '#FCEAE8', 400: '#F2867A', 700: '#B4281B' },
  gray: {
    0: '#FFFFFF',
    50: '#F6FAF7',
    100: '#EBF3ED',
    200: '#DAE6DD',
    400: '#899B8F',
    600: '#516357',
    900: '#111D15',
  },
} as const;

export const colors = {
  sidebar: palette.navy[700],
  sidebarHover: palette.navy[800],
  sidebarActive: palette.navy[900],
  background: palette.gray[50],
  surface: palette.gray[0],
  subtle: palette.gray[100],
  border: palette.gray[200],
  text: palette.gray[900],
  textMuted: palette.gray[600],
  primary: palette.green[500],
  primaryPressed: palette.green[700],
  primarySoft: palette.green[50],
  primaryOnSoft: palette.green[700],
  accent: palette.orange[500],
  accentText: palette.orange[700],
  accentSoft: palette.orange[50],
  highlight: palette.amber[500],
  highlightText: palette.amber[800],
  highlightSoft: palette.amber[50],
  danger: palette.red[700],
  dangerSoft: palette.red[50],
  navy: palette.navy[700],
  navySoft: palette.navy[50],
} as const;
