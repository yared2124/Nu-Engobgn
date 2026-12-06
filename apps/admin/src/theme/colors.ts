/**
 * Admin Design System colour tokens.
 * Mirrors apps/mobile/src/theme/colors.ts with Admin Navy (#1A365D) for the portal shell.
 */
export const palette = {
  green: { 50: '#E9F4ED', 100: '#CFE7D8', 500: '#0F723A', 600: '#0C5F31', 700: '#094B27', 300: '#4FB27A' },
  orange: { 50: '#FDEBE3', 500: '#E05320', 700: '#A93A12', 300: '#F08A62' },
  amber: { 50: '#FEF3DC', 500: '#F5A623', 800: '#5A3A00', 300: '#F8C45F' },
  navy: { 50: '#E6ECF4', 700: '#1A365D', 800: '#142B4B', 900: '#0E1F38', 300: '#8FA6C6' },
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

