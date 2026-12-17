import { buildDirectionsUrl, buildFallbackDirectionsUrl, computeDistanceKm } from './maps';

describe('maps helpers', () => {
  describe('buildDirectionsUrl', () => {
    it('builds iOS Apple Maps URL with encoded label', () => {
      expect(buildDirectionsUrl(12.0317, 39.0473, 'Rock-Hewn Churches of Lalibela', 'ios')).toBe(
        'http://maps.apple.com/?daddr=12.0317,39.0473&q=Rock-Hewn%20Churches%20of%20Lalibela',
      );
    });

    it('builds Android turn-by-turn navigation URI', () => {
      expect(buildDirectionsUrl(12.0317, 39.0473, 'Lalibela', 'android')).toBe(
        'google.navigation:q=12.0317,39.0473',
      );
    });

    it('builds Google Maps HTTPS directions URL for web and fallback', () => {
      expect(buildDirectionsUrl(12.0317, 39.0473, 'Lalibela', 'web')).toBe(
        'https://www.google.com/maps/dir/?api=1&destination=12.0317,39.0473',
      );
      expect(buildFallbackDirectionsUrl(12.0317, 39.0473)).toBe(
        'https://www.google.com/maps/dir/?api=1&destination=12.0317,39.0473',
      );
    });
  });

  describe('computeDistanceKm', () => {
    it('returns 0 for identical coordinates', () => {
      expect(computeDistanceKm(9.0306, 38.7618, 9.0306, 38.7618)).toBe(0);
    });

    it('computes approximate distance between Addis Ababa and Lalibela', () => {
      const km = computeDistanceKm(9.0306, 38.7618, 12.0317, 39.0473);
      expect(km).toBeGreaterThanOrEqual(325);
      expect(km).toBeLessThanOrEqual(345);
    });
  });
});
