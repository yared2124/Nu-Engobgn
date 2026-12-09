import type { TextStyle } from 'react-native';

/**
 * One family: Plus Jakarta Sans for Latin, Noto Sans Ethiopic as fallback so Ge'ez text renders
 * correctly and Amharic can be added later (NFR-I18N-01). Sizes are scalable with system font size (UX-04).
 */
export const fontFamily = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  ethiopic: 'NotoSansEthiopic_400Regular',
  ethiopicBold: 'NotoSansEthiopic_700Bold',
} as const;

export type TextVariant = 'display' | 'title' | 'heading' | 'subheading' | 'body' | 'bodyStrong' | 'caption' | 'label' | 'overline';

export const typography: Record<TextVariant, TextStyle> = {
  display: { fontFamily: fontFamily.bold, fontSize: 32, lineHeight: 40, letterSpacing: -0.6 },
  title: { fontFamily: fontFamily.bold, fontSize: 25, lineHeight: 32, letterSpacing: -0.35 },
  heading: { fontFamily: fontFamily.bold, fontSize: 20, lineHeight: 27, letterSpacing: -0.2 },
  subheading: { fontFamily: fontFamily.semibold, fontSize: 16, lineHeight: 23, letterSpacing: -0.1 },
  body: { fontFamily: fontFamily.regular, fontSize: 15, lineHeight: 23 },
  bodyStrong: { fontFamily: fontFamily.semibold, fontSize: 15, lineHeight: 23 },
  caption: { fontFamily: fontFamily.regular, fontSize: 13, lineHeight: 18 },
  label: { fontFamily: fontFamily.semibold, fontSize: 13, lineHeight: 19, letterSpacing: 0.1 },
  overline: { fontFamily: fontFamily.bold, fontSize: 11, lineHeight: 16, letterSpacing: 1.0, textTransform: 'uppercase' },
};

/** Fonts loaded at startup (see app/_layout.tsx). */
export const FONT_ASSETS = [
  'PlusJakartaSans_400Regular',
  'PlusJakartaSans_500Medium',
  'PlusJakartaSans_600SemiBold',
  'PlusJakartaSans_700Bold',
  'NotoSansEthiopic_400Regular',
  'NotoSansEthiopic_700Bold',
] as const;
