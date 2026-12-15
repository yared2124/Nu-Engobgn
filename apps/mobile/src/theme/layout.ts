/** 4pt spacing grid, radii, elevation, touch targets and motion. */
export const spacing = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;

/** Radius carries hierarchy: soft controls, generous cards, editorial heroes & sheets, full pills. */
export const radius = { sm: 12, md: 18, lg: 24, xl: 30, full: 999 } as const;

export const touchTarget = { min: 48 } as const; // Android 48dp; also satisfies iOS 44pt (UX-04)

export const elevation = {
  none: {},
  subtle: {
    shadowColor: '#111D15',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  card: {
    shadowColor: '#111D15',
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  floating: {
    shadowColor: '#111D15',
    shadowOpacity: 0.16,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  sheet: {
    shadowColor: '#111D15',
    shadowOpacity: 0.14,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: -4 },
    elevation: 10,
  },
} as const;

export const motion = { fast: 120, base: 200, slow: 320 } as const; // ms; respect reduce-motion
export const screenPadding = spacing.lg;
