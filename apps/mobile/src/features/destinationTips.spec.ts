import { formatElevation, getClimateAlert } from './destinationTips';

describe('destinationTips', () => {
  describe('formatElevation', () => {
    it('returns null for nullish inputs', () => {
      expect(formatElevation(null)).toBeNull();
      expect(formatElevation(undefined)).toBeNull();
    });

    it('formats sea level, depressions, and highland elevations', () => {
      expect(formatElevation(0)).toBe('Sea level (0 m)');
      expect(formatElevation(-125)).toBe('125 m below sea level');
      expect(formatElevation(2500)).toBe('2,500 m');
      expect(formatElevation(3260)).toBe('3,260 m');
    });
  });

  describe('getClimateAlert', () => {
    it('returns null for nullish or mid-elevation destinations', () => {
      expect(getClimateAlert(null)).toBeNull();
      expect(getClimateAlert(undefined)).toBeNull();
      expect(getClimateAlert(2500)).toBeNull();
      expect(getClimateAlert(1800)).toBeNull();
    });

    it('returns a high-altitude warning at or above 2,800 m', () => {
      const alert = getClimateAlert(3260);
      expect(alert?.kind).toBe('warning');
      expect(alert?.title).toBe('High altitude');
    });

    it('returns an extreme-heat danger alert at or below 0 m', () => {
      const alert = getClimateAlert(-125);
      expect(alert?.kind).toBe('danger');
      expect(alert?.title).toBe('Extreme heat & below sea level');
    });
  });
});
