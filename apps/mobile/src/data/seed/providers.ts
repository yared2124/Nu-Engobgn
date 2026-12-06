/** SAMPLE providers and services with fictional names. Replace with real, verified listings via the admin dashboard. */
import type { ProviderRow, ServiceRow } from '../mockServer/db';
import { mkId } from './ids';

const img = (slug: string, n: number, caption: string) => ({ url: `https://picsum.photos/seed/${slug}-${n}/1200/800`, caption, alt: caption });

export const providers: ProviderRow[] = [
  { id: mkId('b1', 1), name: 'Rock Church Lodge', region: 'Amhara', isVerified: true, phone: '+251911000001', email: 'booking@rockchurchlodge.example', website: 'https://rockchurchlodge.example', address: 'Lalibela town', latitude: 12.0321, longitude: 39.0466, status: 'PUBLISHED' },
  { id: mkId('b1', 2), name: 'Tana Shore Hotel', region: 'Amhara', isVerified: true, phone: '+251911000002', email: 'reservations@tanashore.example', website: null, address: 'Bahir Dar lakeside', latitude: 11.5952, longitude: 37.3912, status: 'PUBLISHED' },
  { id: mkId('b1', 3), name: 'Meskel Square Suites', region: 'Addis Ababa', isVerified: false, phone: '+251911000003', email: 'stay@meskelsuites.example', website: null, address: 'Addis Ababa', latitude: 9.0107, longitude: 38.7612, status: 'PUBLISHED' },
  { id: mkId('b1', 4), name: 'Selam Highland Guides', region: 'Amhara', isVerified: true, phone: '+251911000004', email: 'guides@selamhighland.example', website: null, address: 'Debark', latitude: 13.15, longitude: 37.9, status: 'PUBLISHED' },
  { id: mkId('b1', 5), name: 'Abay Heritage Tours', region: 'Amhara', isVerified: true, phone: '+251911000005', email: 'info@abayheritage.example', website: 'https://abayheritage.example', address: 'Gondar', latitude: 12.6, longitude: 37.47, status: 'PUBLISHED' },
  { id: mkId('b1', 6), name: 'Afar Horizons Expeditions', region: 'Afar', isVerified: false, phone: '+251911000006', email: 'trips@afarhorizons.example', website: null, address: 'Mekelle', latitude: 13.4967, longitude: 39.4753, status: 'PUBLISHED' },
  { id: mkId('b1', 7), name: 'Unreviewed Provider (draft)', region: 'Oromia', isVerified: false, phone: null, email: null, website: null, address: null, latitude: null, longitude: null, status: 'DRAFT' },
];

const CANCEL = 'Cancellation terms are agreed with the provider once your request is confirmed.';

export const services: ServiceRow[] = [
  {
    id: mkId('e1', 1), providerId: mkId('b1', 1), type: 'HOTEL', name: 'Rock Church Lodge, Lalibela',
    summary: 'Small lodge a short walk from the rock-hewn churches.',
    description: 'A family-run lodge with terraces overlooking the valley. Rooms are simple and clean; breakfast is included. Guides can be arranged at reception.',
    priceFromEtb: 3200, priceToEtb: 5200, maxGuests: 4, status: 'PUBLISHED',
    images: [img('lodge-lalibela', 1, 'Terrace view'), img('lodge-lalibela', 2, 'Standard room')],
    details: { kind: 'HOTEL', starRating: 3, amenities: ['Breakfast included', 'Wi-Fi in lobby', 'Hot water', 'Airport transfer on request'], checkInTime: '13:00', checkOutTime: '11:00' },
    cancellationNote: CANCEL,
  },
  {
    id: mkId('e1', 2), providerId: mkId('b1', 2), type: 'HOTEL', name: 'Tana Shore Hotel, Bahir Dar',
    summary: 'Lakeside hotel with garden rooms and boat-trip bookings.',
    description: 'Located on the shore of Lake Tana with a garden, restaurant and tour desk. Suitable for travellers visiting the island monasteries and Blue Nile Falls.',
    priceFromEtb: 4500, priceToEtb: 8500, maxGuests: 3, status: 'PUBLISHED',
    images: [img('hotel-tana', 1, 'Lakeside garden'), img('hotel-tana', 2, 'Room with lake view')],
    details: { kind: 'HOTEL', starRating: 4, amenities: ['Restaurant', 'Wi-Fi', 'Garden', 'Tour desk'], checkInTime: '14:00', checkOutTime: '12:00' },
    cancellationNote: CANCEL,
  },
  {
    id: mkId('e1', 3), providerId: mkId('b1', 3), type: 'HOTEL', name: 'Meskel Square Suites, Addis Ababa',
    summary: 'Central serviced rooms for stopovers in the capital.',
    description: 'Modern serviced rooms close to the city centre, with kitchenette and 24-hour reception.',
    priceFromEtb: 6000, priceToEtb: 12000, maxGuests: 4, status: 'PUBLISHED',
    images: [img('suites-addis', 1, 'Living area'), img('suites-addis', 2, 'Bedroom')],
    details: { kind: 'HOTEL', starRating: 4, amenities: ['Kitchenette', '24-hour reception', 'Wi-Fi', 'Laundry'], checkInTime: '14:00', checkOutTime: '11:00' },
    cancellationNote: CANCEL,
  },
  {
    id: mkId('e1', 4), providerId: mkId('b1', 4), type: 'TOUR_GUIDE', name: 'Simien trekking guide and scout',
    summary: 'Licensed highland guide for multi-day Simien treks.',
    description: 'Experienced licensed guide for Simien Mountains treks, including route planning, wildlife spotting and coordination of park scouts. Equipment hire can be discussed.',
    priceFromEtb: 2500, priceToEtb: 3500, maxGuests: 8, status: 'PUBLISHED',
    images: [img('guide-simien', 1, 'Trek leader'), img('guide-simien', 2, 'Group on the escarpment')],
    details: { kind: 'TOUR_GUIDE', languages: ['English', 'Amharic'], licenseNo: 'SAMPLE-0001', specialties: ['Trekking', 'Wildlife', 'Photography'] },
    cancellationNote: CANCEL,
  },
  {
    id: mkId('e1', 5), providerId: mkId('b1', 5), type: 'TOUR_GUIDE', name: 'Gondar and Lalibela cultural guide',
    summary: 'History-focused guide for castles, churches and local customs.',
    description: 'A local guide for the Gondar castles and the Lalibela churches who explains history and church etiquette. Day rates; transport not included.',
    priceFromEtb: 1800, priceToEtb: 2400, maxGuests: 10, status: 'PUBLISHED',
    images: [img('guide-culture', 1, 'Guide at the castle')],
    details: { kind: 'TOUR_GUIDE', languages: ['English', 'Amharic', 'French'], licenseNo: 'SAMPLE-0002', specialties: ['History', 'Religion', 'Culture'] },
    cancellationNote: CANCEL,
  },
  {
    id: mkId('e1', 6), providerId: mkId('b1', 5), type: 'TOUR_PACKAGE', name: 'Northern Historic Route, 8 days',
    summary: 'Bahir Dar, Gondar, Simien Mountains and Lalibela with guide and transport.',
    description: 'An eight-day overland and flight itinerary through the historic north, with guide, ground transport and entrance fees listed in the inclusions. Accommodation is mid-range.',
    priceFromEtb: 62000, priceToEtb: 78000, maxGuests: 8, status: 'PUBLISHED',
    images: [img('pkg-north', 1, 'Lalibela at dawn'), img('pkg-north', 2, 'Simien view')],
    details: {
      kind: 'TOUR_PACKAGE', durationDays: 8,
      inclusions: ['Guide', 'Ground transport', 'Accommodation (twin share)', 'Entrance fees'],
      exclusions: ['International flights', 'Visa', 'Tips', 'Personal expenses'],
      itinerary: [
        { day: 1, title: 'Arrive in Bahir Dar' }, { day: 2, title: 'Lake Tana monasteries and Blue Nile Falls' },
        { day: 3, title: 'Drive to Gondar' }, { day: 4, title: 'Gondar castles' }, { day: 5, title: 'Simien Mountains day trek' },
        { day: 6, title: 'Travel to Lalibela' }, { day: 7, title: 'Rock-hewn churches' }, { day: 8, title: 'Departure' },
      ],
    },
    cancellationNote: CANCEL,
  },
  {
    id: mkId('e1', 7), providerId: mkId('b1', 6), type: 'TOUR_PACKAGE', name: 'Danakil Depression expedition, 4 days',
    summary: 'Guided Afar expedition with security escort and camping.',
    description: 'A short expedition to the salt flats, Dallol and Erta Ale with security escort, camping equipment and meals. Physically demanding and very hot.',
    priceFromEtb: 38000, priceToEtb: 46000, maxGuests: 6, status: 'PUBLISHED',
    images: [img('pkg-danakil', 1, 'Salt flats'), img('pkg-danakil', 2, 'Camp under the stars')],
    details: {
      kind: 'TOUR_PACKAGE', durationDays: 4,
      inclusions: ['Guide and escort', 'Camping gear', 'Meals', 'Transport from Mekelle'],
      exclusions: ['Flights to Mekelle', 'Alcohol', 'Tips'],
      itinerary: [{ day: 1, title: 'Mekelle to the Danakil lowlands' }, { day: 2, title: 'Dallol and the salt flats' }, { day: 3, title: 'Erta Ale overnight' }, { day: 4, title: 'Return to Mekelle' }],
    },
    cancellationNote: CANCEL,
  },
  {
    id: mkId('e1', 8), providerId: mkId('b1', 7), type: 'TOUR_GUIDE', name: 'Draft guide listing',
    summary: 'DRAFT service that must not be visible to ordinary users.',
    description: 'Draft.', priceFromEtb: null, priceToEtb: null, maxGuests: 2, status: 'DRAFT', images: [],
    details: { kind: 'TOUR_GUIDE', languages: [], licenseNo: null, specialties: [] }, cancellationNote: CANCEL,
  },
];
