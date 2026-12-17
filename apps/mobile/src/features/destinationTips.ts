import type { IconName } from '../components/Icon';

export interface ClimateAlert {
  kind: 'warning' | 'danger';
  title: string;
  message: string;
}

export interface EthiopiaEssentialTip {
  icon: IconName;
  label: string;
  value: string;
}

/** Formats elevation in meters cleanly for traveler cards, handling sea level and depressions. */
export function formatElevation(meters: number | null | undefined): string | null {
  if (meters == null || Number.isNaN(meters)) return null;
  if (meters === 0) return 'Sea level (0 m)';
  if (meters < 0) return `${Math.abs(meters).toLocaleString('en-US')} m below sea level`;
  return `${meters.toLocaleString('en-US')} m`;
}

/** Returns a contextual health/safety climate alert based on destination altitude. */
export function getClimateAlert(elevationMeters: number | null | undefined): ClimateAlert | null {
  if (elevationMeters == null || Number.isNaN(elevationMeters)) return null;
  if (elevationMeters >= 2800) {
    return {
      kind: 'warning',
      title: 'High altitude',
      message: 'Above 2,800 m — pace yourself, hydrate well, and pack warm layers for cold nights.',
    };
  }
  if (elevationMeters <= 0) {
    return {
      kind: 'danger',
      title: 'Extreme heat & below sea level',
      message:
        'Below sea level with extreme desert heat — travel with a licensed operator and carry extra water.',
    };
  }
  return null;
}

/** Country-wide practical tips shown on every destination's Visitor Info tab. */
export const ETHIOPIA_TRAVEL_ESSENTIALS: readonly EthiopiaEssentialTip[] = [
  {
    icon: 'cash-outline',
    label: 'Currency (ETB)',
    value:
      'Carry Ethiopian Birr cash outside major cities; ATMs and cards are limited in rural sites.',
  },
  {
    icon: 'time-outline',
    label: 'Ethiopian time & calendar',
    value:
      'Local clocks often start at dawn (6 hours behind standard time); confirm pickup times in 24-hour format.',
  },
  {
    icon: 'chatbubbles-outline',
    label: 'Local guides & etiquette',
    value:
      "Greet with 'Selam', ask before photographing people, and hire licensed local guides at heritage sites.",
  },
];
