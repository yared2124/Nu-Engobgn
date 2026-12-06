/** 4pt spacing grid, radii, elevation, touch targets and motion. */
export const spacing = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;

/** Radius carries hierarchy: small controls, medium cards, large sheets, full pills/badges. */
export const radius = { sm: 8, md: 12, lg: 20, full: 999 } as const;

export const touchTarget = { min: 48 } as const; // Android 48dp; also satisfies iOS 44pt (UX-04)

export const elevation = {
  none: {},
  card: { shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
  sheet: { shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 16, shadowOffset: { width: 0, height: -4 }, elevation: 8 },
} as const;

export const motion = { fast: 120, base: 200, slow: 320 } as const; // ms; respect reduce-motion
export const screenPadding = spacing.lg;
