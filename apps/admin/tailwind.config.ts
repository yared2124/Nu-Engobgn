import type { Config } from 'tailwindcss';
import { palette } from './src/theme/colors';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50: palette.navy[50],
          300: palette.navy[300],
          700: palette.navy[700],
          800: palette.navy[800],
          900: palette.navy[900],
        },
        brand: {
          50: palette.green[50],
          100: palette.green[100],
          300: palette.green[300],
          500: palette.green[500],
          600: palette.green[600],
          700: palette.green[700],
        },
        accent: {
          50: palette.orange[50],
          300: palette.orange[300],
          500: palette.orange[500],
          700: palette.orange[700],
        },
        amberBrand: {
          50: palette.amber[50],
          300: palette.amber[300],
          500: palette.amber[500],
          800: palette.amber[800],
        },
        danger: {
          50: palette.red[50],
          400: palette.red[400],
          700: palette.red[700],
        },
        canvas: palette.gray[50],
        surface: palette.gray[0],
        subtle: palette.gray[100],
        line: palette.gray[200],
        ink: palette.gray[900],
        muted: palette.gray[600],
        hint: palette.gray[400],
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Noto Sans Ethiopic"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px 0 rgba(20, 32, 26, 0.04)',
      },
    },
  },
  plugins: [],
};

export default config;

