import { darkColors, lightColors, type ColorTokens } from './colors';
import { typography } from './typography';
import { elevation, motion, radius, screenPadding, spacing, touchTarget } from './layout';

export interface Theme {
  mode: 'light' | 'dark';
  colors: ColorTokens;
  typography: typeof typography;
  spacing: typeof spacing;
  radius: typeof radius;
  elevation: typeof elevation;
  motion: typeof motion;
  touchTarget: typeof touchTarget;
  screenPadding: number;
}

const base = { typography, spacing, radius, elevation, motion, touchTarget, screenPadding };
export const lightTheme: Theme = { mode: 'light', colors: lightColors, ...base };
export const darkTheme: Theme = { mode: 'dark', colors: darkColors, ...base };
