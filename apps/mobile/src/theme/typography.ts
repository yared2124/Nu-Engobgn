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

export type TextVariant = 'display' | 'title' | 'heading' | 'subheading' | 'body' | 'bodyStrong' | 'caption' | 'label';

export const typography: Record<TextVariant, TextStyle> = {
  display: { fontFamily: fontFamily.bold, fontSize: 30, lineHeight: 38, letterSpacing: -0.4 },
  title: { fontFamily: fontFamily.bold, fontSize: 24, lineHeight: 32, letterSpacing: -0.2 },
  heading: { fontFamily: fontFamily.semibold, fontSize: 20, lineHeight: 28 },
  subheading: { fontFamily: fontFamily.semibold, fontSize: 16, lineHeight: 24 },
  body: { fontFamily: fontFamily.regular, fontSize: 16, lineHeight: 24 },
  bodyStrong: { fontFamily: fontFamily.semibold, fontSize: 16, lineHeight: 24 },
  caption: { fontFamily: fontFamily.regular, fontSize: 13, lineHeight: 18 },
  label: { fontFamily: fontFamily.medium, fontSize: 14, lineHeight: 20 },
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
