/**
 * International editorial tourism colour system: "Warm Highland Teal & Terracotta".
 *
 * - Primary: Deep Highland Emerald-Teal (#0B6B60) — adventurous, serene, authoritative.
 * - Canvas: Warm Ivory Sand (#FAF7F2) + Crisp White cards (#FFFFFF) — sunlit editorial warmth.
 * - Accent: Lalibela Terracotta (#D4552B / text-safe #A83B17) — vibrant travel highlights & favorites.
 * - Highlight: Sunlit Ethiopian Gold (#E69B19 / text #4A2D00) — ratings, badges & amber status.
 *
 * Every text/surface pair is verified against WCAG 2.1 AA in both light and dark modes (colors.spec.ts).
 */
export const palette = {
  teal: {
    50: '#E6F3F1',
    100: '#C4E4DF',
    300: '#4CC3B3',
    400: '#6FD1C4',
    500: '#0B6B60',
    600: '#095A51',
    700: '#084F47',
    800: '#0A4640',
    900: '#082E2A',
  },
  terracotta: {
    50: '#FDECE5',
    300: '#F08A62',
    400: '#F49D7A',
    500: '#D4552B',
    700: '#A83B17',
  },
  gold: {
    50: '#FDF3DC',
    300: '#F5BC4E',
    500: '#E69B19',
    800: '#4A2D00',
  },
  navy: {
    50: '#E8EEF5',
    300: '#97B4D8',
    700: '#1A365D',
  },
  crimson: {
    50: '#FCEAE8',
    400: '#F2867A',
    500: '#F69D93',
    700: '#B4281B',
    800: '#9E2115',
  },
  sand: {
    0: '#FFFFFF',
    50: '#FAF7F2',
    100: '#F3EDE3',
    150: '#EFEAE1',
    200: '#E5DDD0',
    400: '#8F9893',
    600: '#55615C',
    900: '#172220',
  },
  dark: {
    bg: '#0D1514',
    surface: '#14201F',
    raised: '#1C2C2A',
    border: '#2A3D3A',
    text: '#F3EFE8',
    textMuted: '#A3B3AE',
  },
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
  accent: string; // icons, hearts, decorative badges
  accentText: string; // text-safe terracotta
  accentSoft: string;
  highlight: string; // sunlit gold fills & stars
  highlightText: string;
  highlightSoft: string;
  heroBg: string; // rich editorial banner background
  heroSurface: string; // elevated pill/card inside hero banner
  heroText: string;
  heroTextMuted: string;
  scrim: string; // dark translucent overlay on photography
  scrimLight: string; // frosted light pill over photography
  danger: string;
  dangerSoft: string;
  dangerText: string;
  link: string;
  overlay: string;
  focusRing: string;
  status: Record<'PENDING' | 'CONFIRMED' | 'REJECTED' | 'CANCELLED' | 'EXPIRED' | 'COMPLETED', { bg: string; fg: string }>;
}

export const lightColors: ColorTokens = {
  background: palette.sand[50],
  surface: palette.sand[0],
  surfaceRaised: palette.sand[100],
  border: palette.sand[200],
  text: palette.sand[900],
  textMuted: palette.sand[600],
  textOnPrimary: palette.sand[0],
  primary: palette.teal[500],
  primaryPressed: palette.teal[700],
  primarySoft: palette.teal[50],
  primaryOnSoft: palette.teal[700],
  accent: palette.terracotta[500],
  accentText: palette.terracotta[700],
  accentSoft: palette.terracotta[50],
  highlight: palette.gold[500],
  highlightText: palette.gold[800],
  highlightSoft: palette.gold[50],
  heroBg: palette.teal[800],
  heroSurface: '#125B53',
  heroText: palette.sand[50],
  heroTextMuted: '#C4DFDA',
  scrim: 'rgba(15, 24, 22, 0.56)',
  scrimLight: 'rgba(255, 255, 255, 0.92)',
  danger: palette.crimson[700],
  dangerSoft: palette.crimson[50],
  dangerText: palette.crimson[800],
  link: palette.teal[500],
  overlay: 'rgba(15, 24, 22, 0.52)',
  focusRing: palette.teal[500],
  status: {
    PENDING: { bg: palette.gold[50], fg: palette.gold[800] },
    CONFIRMED: { bg: palette.teal[50], fg: palette.teal[700] },
    REJECTED: { bg: palette.crimson[50], fg: palette.crimson[800] },
    CANCELLED: { bg: palette.sand[150], fg: palette.sand[600] },
    EXPIRED: { bg: palette.sand[150], fg: palette.sand[600] },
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
  textOnPrimary: '#081C19',
  primary: palette.teal[300],
  primaryPressed: palette.teal[400],
  primarySoft: '#133430',
  primaryOnSoft: '#9EE6DC',
  accent: palette.terracotta[300],
  accentText: palette.terracotta[400],
  accentSoft: '#391F15',
  highlight: palette.gold[300],
  highlightText: '#2B1B00',
  highlightSoft: '#382A0A',
  heroBg: '#102B28',
  heroSurface: '#183C38',
  heroText: palette.dark.text,
  heroTextMuted: '#B5D1CC',
  scrim: 'rgba(8, 15, 14, 0.68)',
  scrimLight: 'rgba(20, 32, 31, 0.90)',
  danger: palette.crimson[400],
  dangerSoft: '#3A1B18',
  dangerText: palette.crimson[500],
  link: palette.teal[300],
  overlay: 'rgba(0, 0, 0, 0.65)',
  focusRing: palette.teal[300],
  status: {
    PENDING: { bg: '#382A0A', fg: palette.gold[300] },
    CONFIRMED: { bg: '#133430', fg: '#9EE6DC' },
    REJECTED: { bg: '#3A1B18', fg: palette.crimson[500] },
    CANCELLED: { bg: palette.dark.raised, fg: palette.dark.textMuted },
    EXPIRED: { bg: palette.dark.raised, fg: palette.dark.textMuted },
    COMPLETED: { bg: '#18283C', fg: palette.navy[300] },
  },
};
