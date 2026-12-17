import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50: 'rgb(var(--c-navy-50) / <alpha-value>)',
          300: 'rgb(var(--c-navy-300) / <alpha-value>)',
          700: 'rgb(var(--c-navy-700) / <alpha-value>)',
          800: 'rgb(var(--c-navy-800) / <alpha-value>)',
          900: 'rgb(var(--c-navy-900) / <alpha-value>)',
        },
        brand: {
          50: 'rgb(var(--c-brand-50) / <alpha-value>)',
          100: 'rgb(var(--c-brand-100) / <alpha-value>)',
          300: 'rgb(var(--c-brand-300) / <alpha-value>)',
          500: 'rgb(var(--c-brand-500) / <alpha-value>)',
          600: 'rgb(var(--c-brand-600) / <alpha-value>)',
          700: 'rgb(var(--c-brand-700) / <alpha-value>)',
        },
        mint: {
          50: 'rgb(var(--c-mint-50) / <alpha-value>)',
          100: 'rgb(var(--c-mint-100) / <alpha-value>)',
          300: 'rgb(var(--c-mint-300) / <alpha-value>)',
          500: 'rgb(var(--c-mint-500) / <alpha-value>)',
          700: 'rgb(var(--c-mint-700) / <alpha-value>)',
        },
        skyBrand: {
          50: 'rgb(var(--c-sky-50) / <alpha-value>)',
          100: 'rgb(var(--c-sky-100) / <alpha-value>)',
          300: 'rgb(var(--c-sky-300) / <alpha-value>)',
          500: 'rgb(var(--c-sky-500) / <alpha-value>)',
          700: 'rgb(var(--c-sky-700) / <alpha-value>)',
        },
        blush: {
          50: 'rgb(var(--c-blush-50) / <alpha-value>)',
          100: 'rgb(var(--c-blush-100) / <alpha-value>)',
          300: 'rgb(var(--c-blush-300) / <alpha-value>)',
          500: 'rgb(var(--c-blush-500) / <alpha-value>)',
          700: 'rgb(var(--c-blush-700) / <alpha-value>)',
        },
        accent: {
          50: 'rgb(var(--c-accent-50) / <alpha-value>)',
          300: 'rgb(var(--c-accent-300) / <alpha-value>)',
          500: 'rgb(var(--c-accent-500) / <alpha-value>)',
          700: 'rgb(var(--c-accent-700) / <alpha-value>)',
        },
        amberBrand: {
          50: 'rgb(var(--c-amber-50) / <alpha-value>)',
          300: 'rgb(var(--c-amber-300) / <alpha-value>)',
          500: 'rgb(var(--c-amber-500) / <alpha-value>)',
          800: 'rgb(var(--c-amber-800) / <alpha-value>)',
        },
        danger: {
          50: 'rgb(var(--c-danger-50) / <alpha-value>)',
          400: 'rgb(var(--c-danger-400) / <alpha-value>)',
          700: 'rgb(var(--c-danger-700) / <alpha-value>)',
        },
        sidebar: 'rgb(var(--c-sidebar) / <alpha-value>)',
        canvas: 'rgb(var(--c-canvas) / <alpha-value>)',
        surface: 'rgb(var(--c-surface) / <alpha-value>)',
        subtle: 'rgb(var(--c-subtle) / <alpha-value>)',
        line: 'rgb(var(--c-line) / <alpha-value>)',
        ink: 'rgb(var(--c-ink) / <alpha-value>)',
        muted: 'rgb(var(--c-muted) / <alpha-value>)',
        hint: 'rgb(var(--c-hint) / <alpha-value>)',
      },
      fontFamily: {
        sans: [
          'var(--font-sans)',
          '"Plus Jakarta Sans"',
          '"Noto Sans Ethiopic"',
          'system-ui',
          'sans-serif',
        ],
        display: ['var(--font-display)', 'Georgia', 'serif'],
      },
      boxShadow: {
        card: '0 1px 2px 0 rgba(17, 29, 31, 0.03), 0 8px 24px -16px rgba(17, 29, 31, 0.08)',
        float: '0 12px 32px -12px rgba(17, 29, 31, 0.14)',
      },
    },
  },
  plugins: [],
};

export default config;
