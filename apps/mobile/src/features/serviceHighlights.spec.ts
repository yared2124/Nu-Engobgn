import { buildServiceInclusions } from './serviceHighlights';

describe('buildServiceInclusions', () => {
  it('returns package inclusions and exclusions directly', () => {
    expect(
      buildServiceInclusions({
        kind: 'TOUR_PACKAGE',
        durationDays: 8,
        inclusions: ['Guide', 'Transport'],
        exclusions: ['Flights', 'Tips'],
        itinerary: [{ day: 1, title: 'Arrive' }],
      }),
    ).toEqual({
      included: ['Guide', 'Transport'],
      excluded: ['Flights', 'Tips'],
    });
  });

  it('maps hotel amenities and offline payment note', () => {
    expect(
      buildServiceInclusions({
        kind: 'HOTEL',
        starRating: 3,
        amenities: ['Breakfast', 'Wi-Fi'],
        checkInTime: '13:00',
        checkOutTime: '11:00',
      }),
    ).toEqual({
      included: ['Breakfast', 'Wi-Fi'],
      excluded: ['In-app payment (pay directly at the property)'],
    });
  });

  it('formats tour guide inclusions and handles empty fields cleanly', () => {
    expect(
      buildServiceInclusions({
        kind: 'TOUR_GUIDE',
        languages: ['English', 'Amharic'],
        specialties: ['Trekking', 'Wildlife'],
        licenseNo: 'SAMPLE-0001',
      }),
    ).toEqual({
      included: [
        'Guided in English, Amharic',
        'Focus: Trekking, Wildlife',
        'Licensed guide (SAMPLE-0001)',
      ],
      excluded: ['Transport and site entry fees unless agreed', 'Personal expenses and tips'],
    });

    expect(
      buildServiceInclusions({
        kind: 'TOUR_GUIDE',
        languages: [],
        specialties: [],
        licenseNo: null,
      }),
    ).toEqual({
      included: [],
      excluded: ['Transport and site entry fees unless agreed', 'Personal expenses and tips'],
    });
  });
});
