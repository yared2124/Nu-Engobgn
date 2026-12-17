/**
 * Misty Forest & Lush Emerald colour system for Nu Engobgn.
 *
 * - Primary: Lush Emerald Green (#0E8416, vibrant decorative #16B81E) — fresh, nature-led CTAs & active states.
 * - Canvas: Crisp Mint-Tinted Off-White (#F6FAF7) + Pure White cards (#FFFFFF) + soft mint top wash (#DDF2E1).
 * - Accent: Vivid Coral Heart (#E53935 / text-safe #C62828) — favorites & urgent highlights.
 * - Highlight: Warm Starlight Amber (#F5B400 / text #4A3300) — ratings & stars.
 * - Surfaces & Glass: Frosted dark-forest glass overlays over photography + floating pill navigation.
 *
 * Every text/surface pair is verified against WCAG 2.1 AA in both light and dark modes (colors.spec.ts).
 */
export const palette = {
  emerald: {
    50: '#E6F7E9',
    100: '#CBEFD2',
    200: '#A5E3B1',
    300: '#3BE04B',
    400: '#5BE868',
    vibrant: '#16B81E',
    500: '#0E8416',
    600: '#0C7413',
    700: '#0A6510',
    800: '#0E3317',
    900: '#0A2411',
  },
  coral: {
    50: '#FDECEC',
    300: '#F46B68',
    400: '#F98B88',
    500: '#E53935',
    700: '#C62828',
  },
  amber: {
    50: '#FEF6DC',
    300: '#F8CB46',
    500: '#F5B400',
    800: '#4A3300',
  },
  slateBlue: {
    50: '#E8F0F8',
    300: '#92B8DE',
    700: '#1D426B',
  },
  crimson: {
    50: '#FCEAE8',
    400: '#F2867A',
    500: '#F69D93',
    700: '#B4281B',
    800: '#9E2115',
  },
  mist: {
    0: '#FFFFFF',
    50: '#F5FAF6',
    75: '#EEF7F0',
    100: '#EAF4EC',
    150: '#E2EFE5',
    200: '#D9E7DC',
    400: '#85988B',
    600: '#516357',
    900: '#111D15',
  },
  dark: {
    bg: '#0B120E',
    surface: '#131E17',
    raised: '#1A2920',
    border: '#273C2E',
    text: '#F2F7F3',
    textMuted: '#9EB5A5',
  },
} as const;

/** Official Google Identity mark colours (kept inside theme so screens never hard-code hex). */
export const googleBrand = {
  blue: '#4285F4',
  green: '#34A853',
  yellow: '#FBBC05',
  red: '#EA4335',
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
  primaryVibrant: string; // vivid decorative green for icons, glows, and active rings
  primaryPressed: string;
  primarySoft: string;
  primaryOnSoft: string;
  mintWash: string; // soft mint atmospheric top gradient start
  accent: string; // icons, hearts, decorative badges
  accentText: string; // text-safe coral-red
  accentSoft: string;
  highlight: string; // warm starlight gold fills & stars
  highlightText: string;
  highlightSoft: string;
  heroBg: string; // deep misty pine banner background
  heroSurface: string; // elevated pill/card inside hero banner
  heroText: string;
  heroTextMuted: string;
  scrim: string; // dark translucent overlay on photography
  scrimLight: string; // frosted light pill over photography
  glassDark: string; // dark frosted glass card/bar surface
  glassDarkBorder: string; // subtle highlight rim on dark glass
  glassLight: string; // light frosted glass pill surface
  glassLightBorder: string;
  onMedia: string; // crisp white text/icons over photography & dark glass
  scrimBase: string; // dark forest base colour for SVG photo scrim gradients
  danger: string;
  dangerSoft: string;
  dangerText: string;
  link: string;
  overlay: string;
  focusRing: string;
  status: Record<
    'PENDING' | 'CONFIRMED' | 'REJECTED' | 'CANCELLED' | 'EXPIRED' | 'COMPLETED',
    { bg: string; fg: string }
  >;
}

export const lightColors: ColorTokens = {
  background: palette.mist[50],
  surface: palette.mist[0],
  surfaceRaised: palette.mist[100],
  border: palette.mist[200],
  text: palette.mist[900],
  textMuted: palette.mist[600],
  textOnPrimary: palette.mist[0],
  primary: palette.emerald[500],
  primaryVibrant: palette.emerald.vibrant,
  primaryPressed: palette.emerald[700],
  primarySoft: palette.emerald[50],
  primaryOnSoft: palette.emerald[700],
  mintWash: '#DFF3E3',
  accent: palette.coral[500],
  accentText: palette.coral[700],
  accentSoft: palette.coral[50],
  highlight: palette.amber[500],
  highlightText: palette.amber[800],
  highlightSoft: palette.amber[50],
  heroBg: '#12261A',
  heroSurface: '#1C3826',
  heroText: palette.mist[50],
  heroTextMuted: '#B9D4C0',
  scrim: 'rgba(12, 24, 16, 0.58)',
  scrimLight: 'rgba(255, 255, 255, 0.90)',
  glassDark: 'rgba(17, 29, 21, 0.68)',
  glassDarkBorder: 'rgba(255, 255, 255, 0.24)',
  glassLight: 'rgba(255, 255, 255, 0.84)',
  glassLightBorder: 'rgba(255, 255, 255, 0.62)',
  onMedia: palette.mist[0],
  scrimBase: '#0B160F',
  danger: palette.crimson[700],
  dangerSoft: palette.crimson[50],
  dangerText: palette.crimson[800],
  link: palette.emerald[500],
  overlay: 'rgba(12, 24, 16, 0.54)',
  focusRing: palette.emerald[500],
  status: {
    PENDING: { bg: palette.amber[50], fg: palette.amber[800] },
    CONFIRMED: { bg: palette.emerald[50], fg: palette.emerald[700] },
    REJECTED: { bg: palette.crimson[50], fg: palette.crimson[800] },
    CANCELLED: { bg: palette.mist[150], fg: palette.mist[600] },
    EXPIRED: { bg: palette.mist[150], fg: palette.mist[600] },
    COMPLETED: { bg: palette.slateBlue[50], fg: palette.slateBlue[700] },
  },
};

export const darkColors: ColorTokens = {
  background: palette.dark.bg,
  surface: palette.dark.surface,
  surfaceRaised: palette.dark.raised,
  border: palette.dark.border,
  text: palette.dark.text,
  textMuted: palette.dark.textMuted,
  textOnPrimary: '#061F09',
  primary: palette.emerald[300],
  primaryVibrant: palette.emerald[400],
  primaryPressed: palette.emerald[400],
  primarySoft: '#112E16',
  primaryOnSoft: '#9DF0A4',
  mintWash: '#102917',
  accent: palette.coral[300],
  accentText: palette.coral[400],
  accentSoft: '#381818',
  highlight: palette.amber[300],
  highlightText: '#2A1D00',
  highlightSoft: '#362A08',
  heroBg: '#0E2115',
  heroSurface: '#163220',
  heroText: palette.dark.text,
  heroTextMuted: '#B2CFB9',
  scrim: 'rgba(7, 14, 10, 0.72)',
  scrimLight: 'rgba(19, 30, 23, 0.88)',
  glassDark: 'rgba(14, 24, 18, 0.82)',
  glassDarkBorder: 'rgba(255, 255, 255, 0.16)',
  glassLight: 'rgba(26, 41, 32, 0.86)',
  glassLightBorder: 'rgba(255, 255, 255, 0.14)',
  onMedia: palette.mist[0],
  scrimBase: '#070E0A',
  danger: palette.crimson[400],
  dangerSoft: '#3A1B18',
  dangerText: palette.crimson[500],
  link: palette.emerald[300],
  overlay: 'rgba(0, 0, 0, 0.68)',
  focusRing: palette.emerald[300],
  status: {
    PENDING: { bg: '#362A08', fg: palette.amber[300] },
    CONFIRMED: { bg: '#112E16', fg: '#9DF0A4' },
    REJECTED: { bg: '#3A1B18', fg: palette.crimson[500] },
    CANCELLED: { bg: palette.dark.raised, fg: palette.dark.textMuted },
    EXPIRED: { bg: palette.dark.raised, fg: palette.dark.textMuted },
    COMPLETED: { bg: '#17273A', fg: palette.slateBlue[300] },
  },
};
