import type { BookingDto, DestinationSummary, TripDetail } from '../types/api';
import { estimateTripBudget, formatBudgetRange, formatShareableItinerary } from './tripSummary';

const baseDest: DestinationSummary & { available: boolean } = {
  id: 'd1',
  slug: 'lalibela',
  name: 'Rock-Hewn Churches of Lalibela',
  summary: 'Monolithic churches carved from volcanic rock.',
  region: 'Amhara',
  city: 'Lalibela',
  coverImageUrl: null,
  avgRating: 4.9,
  reviewCount: 12,
  categories: ['Historical'],
  latitude: 12.0317,
  longitude: 39.0473,
  isFavorite: false,
  available: true,
};

const trip: TripDetail = {
  id: 't1',
  title: 'Historic North Escape',
  description: 'Lalibela and Simien highlands',
  startDate: '2026-10-14',
  endDate: '2026-10-17',
  status: 'PLANNED',
  itemCount: 1,
  createdAt: '2026-10-01T10:00:00.000Z',
  items: [
    {
      id: 'i1',
      tripId: 't1',
      destination: baseDest,
      visitDate: '2026-10-14',
      startTime: '09:00',
      endTime: '12:00',
      notes: 'Bring socks for churches',
      displayOrder: 0,
      outOfRange: false,
    },
  ],
};

function makeBooking(overrides: Partial<BookingDto>): BookingDto {
  return {
    id: 'b1',
    status: 'CONFIRMED',
    service: {
      id: 's1',
      name: 'Rock Church Lodge',
      type: 'HOTEL',
      providerName: 'Rock Church Lodge',
      priceFromEtb: 3000,
      priceToEtb: 5000,
    },
    startDate: '2026-10-14',
    endDate: '2026-10-16',
    guestCount: 2,
    contactName: 'Yared',
    contactPhone: '+251911000000',
    userNote: null,
    adminNote: null,
    tripId: 't1',
    createdAt: '2026-10-01T10:00:00.000Z',
    expiresAt: '2026-10-08T10:00:00.000Z',
    history: [],
    ...overrides,
  };
}

describe('tripSummary', () => {
  describe('estimateTripBudget', () => {
    it('calculates hotel nights, guide days, and package flat rates while ignoring excluded statuses and other trips', () => {
      const bookings: BookingDto[] = [
        // Hotel 2 nights: 3000-5000 * 2 = 6000-10000
        makeBooking({ id: 'b-hotel' }),
        // Tour guide 3 days (14..16 inclusive = 3 days): 1500-2000 * 3 = 4500-6000
        makeBooking({
          id: 'b-guide',
          status: 'PENDING',
          service: {
            id: 's2',
            name: 'Highland Guide',
            type: 'TOUR_GUIDE',
            providerName: 'Selam Guides',
            priceFromEtb: 1500,
            priceToEtb: 2000,
          },
          startDate: '2026-10-14',
          endDate: '2026-10-16',
        }),
        // Tour package flat rate: 12000-12000 * 1
        makeBooking({
          id: 'b-pkg',
          service: {
            id: 's3',
            name: 'North Circuit 4d',
            type: 'TOUR_PACKAGE',
            providerName: 'Abay Tours',
            priceFromEtb: 12000,
            priceToEtb: null,
          },
          endDate: null,
        }),
        // Unpriced booking
        makeBooking({
          id: 'b-unpriced',
          service: {
            id: 's4',
            name: 'Custom Airport Transfer',
            type: 'TOUR_GUIDE',
            providerName: 'Custom',
            priceFromEtb: null,
            priceToEtb: null,
          },
        }),
        // Ignored cancelled booking
        makeBooking({ id: 'b-cancelled', status: 'CANCELLED' }),
        // Ignored rejected booking
        makeBooking({ id: 'b-rejected', status: 'REJECTED' }),
        // Ignored expired booking
        makeBooking({ id: 'b-expired', status: 'EXPIRED' }),
        // Ignored booking for another trip
        makeBooking({ id: 'b-other-trip', tripId: 't-other' }),
      ];

      const est = estimateTripBudget(trip, bookings);
      expect(est.tripDays).toBe(4);
      expect(est.activeBookings).toHaveLength(4);
      expect(est.unpricedCount).toBe(1);
      expect(est.lines.find((l) => l.bookingId === 'b-hotel')?.unitLabel).toBe('2 nights');
      expect(est.lines.find((l) => l.bookingId === 'b-guide')?.unitLabel).toBe('3 days');
      expect(est.lines.find((l) => l.bookingId === 'b-pkg')?.unitLabel).toBeNull();
      expect(est.minEtb).toBe(22500);
      expect(est.maxEtb).toBe(28000);
      expect(est.perDayMinEtb).toBe(5625);
      expect(est.perDayMaxEtb).toBe(7000);
    });

    it('returns zeroes when no bookings are linked', () => {
      const est = estimateTripBudget(trip, []);
      expect(est.tripDays).toBe(4);
      expect(est.minEtb).toBe(0);
      expect(est.maxEtb).toBe(0);
      expect(est.perDayMinEtb).toBe(0);
      expect(est.lines).toEqual([]);
    });
  });

  describe('formatBudgetRange', () => {
    it('formats single values and ranges in ETB', () => {
      expect(formatBudgetRange(6000, 6000)).toBe('ETB 6,000');
      expect(formatBudgetRange(6000, 10000)).toBe('ETB 6,000 – ETB 10,000');
    });
  });

  describe('formatShareableItinerary', () => {
    it('renders day headers, stops, linked bookings, budget total, and signature', () => {
      const text = formatShareableItinerary(trip, [makeBooking({ id: 'b-hotel' })]);
      expect(text).toContain('Historic North Escape');
      expect(text).toContain('Day 1 · 14 Oct 2026');
      expect(text).toContain('Rock-Hewn Churches of Lalibela (Amhara) · 09:00 – 12:00');
      expect(text).toContain('Note: Bring socks for churches');
      expect(text).toContain('Rock Church Lodge [CONFIRMED]');
      expect(text).toContain('Estimated total: ETB 6,000 – ETB 10,000 (indicative)');
      expect(text).toContain('Planned with Nu Engobgn');
    });
  });
});
