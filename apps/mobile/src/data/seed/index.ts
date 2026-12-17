import type {
  BookingRow,
  Db,
  NotificationRow,
  ReviewRow,
  TripItemRow,
  TripRow,
  UserRow,
} from '../mockServer/db';
import { mockHash } from '../mockServer/crypto';
import { addDays, todayEat } from '../../lib/dates';
import { categories } from './categories';
import { destinations } from './destinations';
import { mkId } from './ids';
import { providers, services } from './providers';

/** Demo logins (mock mode only). Shown on the login screen in development. */
export const DEMO_ACCOUNTS = {
  verified: { email: 'demo@nuengobgn.test', password: 'Password123!' },
  unverified: { email: 'new@nuengobgn.test', password: 'Password123!' },
};

const iso = (now: Date, minusHours: number) =>
  new Date(now.getTime() - minusHours * 3600_000).toISOString();

function makeUser(
  n: number,
  name: string,
  email: string,
  verified: boolean,
  now: Date,
  extra: Partial<UserRow> = {},
): UserRow {
  return {
    id: mkId('a1', n),
    email,
    passwordHash: mockHash('Password123!'),
    role: 'TOURIST',
    status: verified ? 'ACTIVE' : 'UNVERIFIED',
    name,
    phone: null,
    imageUrl: null,
    emailVerifiedAt: verified ? iso(now, 24 * 30) : null,
    pendingEmail: null,
    verifyCode: verified ? null : '123456',
    resetCode: null,
    failedLogins: 0,
    lockedUntil: null,
    promotions: false,
    createdAt: iso(now, 24 * 40),
    ...extra,
  };
}

/** Builds the initial mock database. Dates are relative to "now" so demo trips and bookings are always upcoming. */
export function buildSeed(now: Date = new Date()): Db {
  const today = todayEat(now);
  const demo = mkId('a1', 1);
  const users: UserRow[] = [
    makeUser(1, 'Demo Traveler', DEMO_ACCOUNTS.verified.email, true, now, {
      phone: '+251911234567',
    }),
    makeUser(2, 'New Traveler', DEMO_ACCOUNTS.unverified.email, false, now),
    makeUser(3, 'Hanna T.', 'hanna@example.test', true, now),
    makeUser(4, 'Daniel M.', 'daniel@example.test', true, now),
    makeUser(5, 'Sara K.', 'sara@example.test', true, now),
    { ...makeUser(6, 'Site Admin', 'admin@nuengobgn.test', true, now), role: 'ADMIN' },
  ];

  const rev = (
    n: number,
    userN: number,
    destN: number,
    rating: number,
    comment: string,
    status: ReviewRow['status'] = 'PUBLISHED',
    extra: Partial<Pick<ReviewRow, 'photos' | 'helpfulUserIds'>> = {},
  ): ReviewRow => ({
    id: mkId('a3', n),
    userId: mkId('a1', userN),
    destinationId: mkId('d1', destN),
    rating,
    comment,
    status,
    photos: [],
    helpfulUserIds: [],
    createdAt: iso(now, 24 * (20 - n)),
    updatedAt: iso(now, 24 * (20 - n)),
    ...extra,
  });
  const reviews: ReviewRow[] = [
    rev(1, 3, 1, 5, 'Unforgettable. Go early in the morning and take a guide.', 'PUBLISHED', {
      photos: [
        'https://picsum.photos/seed/rev-lalibela-1/800/600',
        'https://picsum.photos/seed/rev-lalibela-2/800/600',
      ],
      helpfulUserIds: [mkId('a1', 4), mkId('a1', 5)],
    }),
    rev(2, 4, 1, 5, 'The most impressive place I have visited in Ethiopia.', 'PUBLISHED', {
      photos: ['https://picsum.photos/seed/rev-lalibela-3/800/600'],
      helpfulUserIds: [mkId('a1', 3)],
    }),
    rev(3, 5, 1, 4, 'Amazing but crowded around holidays. Wear shoes that are easy to remove.'),
    rev(4, 3, 2, 4, 'Interesting castles and good value. Combine with the church nearby.'),
    rev(5, 4, 3, 5, 'Hard trekking but the views and gelada monkeys are worth it.', 'PUBLISHED', {
      photos: [
        'https://picsum.photos/seed/rev-simien-1/800/600',
        'https://picsum.photos/seed/rev-simien-2/800/600',
      ],
      helpfulUserIds: [mkId('a1', 3), mkId('a1', 5)],
    }),
    rev(6, 5, 3, 5, 'Great with a good guide. Bring warm clothes.'),
    rev(7, 3, 4, 4, 'Peaceful boat trip. The falls depend a lot on the season.'),
    rev(8, 4, 5, 4, 'Great history. Plan a full day.'),
    rev(9, 5, 7, 5, 'A maze of lanes and friendly people.'),
    rev(10, 3, 8, 4, 'Wild landscape and great birdlife.'),
    rev(11, 4, 9, 3, 'Worth a short visit, some signs could be clearer.'),
  ];

  const tripId = mkId('f1', 1);
  const trips: TripRow[] = [
    {
      id: tripId,
      userId: demo,
      title: 'Northern Ethiopia Journey',
      description: 'Lakes, castles, mountains and rock churches.',
      startDate: addDays(today, 30),
      endDate: addDays(today, 36),
      status: 'PLANNED',
      createdAt: iso(now, 72),
      updatedAt: iso(now, 72),
    },
  ];
  const item = (
    n: number,
    destN: number,
    dayOffset: number,
    order: number,
    notes: string | null,
  ): TripItemRow => ({
    id: mkId('f1', 100 + n),
    tripId,
    destinationId: mkId('d1', destN),
    visitDate: addDays(today, dayOffset),
    startTime: null,
    endTime: null,
    notes,
    displayOrder: order,
  });
  const tripItems: TripItemRow[] = [
    item(1, 4, 31, 1, 'Boat trip to the island monasteries'),
    item(2, 2, 33, 2, null),
    item(3, 3, 34, 3, 'Two-day trek, pack warm clothes'),
    item(4, 1, 36, 4, 'Arrive the evening before'),
  ];

  const svcSnap = (sn: number) => {
    const s = services.find((x) => x.id === mkId('e1', sn))!;
    const p = providers.find((x) => x.id === s.providerId)!;
    return {
      id: s.id,
      name: s.name,
      type: s.type,
      providerName: p.name,
      priceFromEtb: s.priceFromEtb,
      priceToEtb: s.priceToEtb,
    };
  };
  const mkBooking = (
    n: number,
    sn: number,
    status: BookingRow['status'],
    startOffset: number,
    endOffset: number | null,
    guests: number,
    createdHoursAgo: number,
    history: BookingRow['history'],
    extra: Partial<BookingRow> = {},
  ): BookingRow => ({
    id: mkId('a2', n),
    userId: demo,
    serviceId: mkId('e1', sn),
    tripId: null,
    serviceSnapshot: svcSnap(sn),
    startDate: addDays(today, startOffset),
    endDate: endOffset == null ? null : addDays(today, endOffset),
    guestCount: guests,
    contactName: 'Demo Traveler',
    contactPhone: '+251911234567',
    userNote: null,
    adminNote: null,
    adminNoteVisibleToUser: false,
    status,
    idempotencyKey: `seed-${n}`,
    version: history.length,
    expiresAt: iso(now, -24 * 7 + createdHoursAgo),
    createdAt: iso(now, createdHoursAgo),
    history,
    ...extra,
  });
  const bookings: BookingRow[] = [
    mkBooking(1, 1, 'PENDING', 35, 37, 2, 20, [
      { status: 'PENDING', at: iso(now, 20), reason: null, actor: 'USER' },
    ]),
    mkBooking(
      2,
      4,
      'CONFIRMED',
      34,
      36,
      2,
      60,
      [
        { status: 'PENDING', at: iso(now, 60), reason: null, actor: 'USER' },
        { status: 'CONFIRMED', at: iso(now, 36), reason: null, actor: 'ADMIN' },
      ],
      {
        adminNote:
          'Guide confirmed. Meet at Debark at 8:00. Payment is arranged directly with the guide.',
        adminNoteVisibleToUser: true,
      },
    ),
    mkBooking(
      3,
      3,
      'REJECTED',
      10,
      12,
      5,
      120,
      [
        { status: 'PENDING', at: iso(now, 120), reason: null, actor: 'USER' },
        {
          status: 'REJECTED',
          at: iso(now, 100),
          reason: 'No rooms available for 5 guests on those dates.',
          actor: 'ADMIN',
        },
      ],
      {
        adminNote: 'No rooms available for 5 guests on those dates.',
        adminNoteVisibleToUser: true,
      },
    ),
  ];

  const notif = (
    n: number,
    title: string,
    body: string,
    bookingId: string,
    hoursAgo: number,
    read: boolean,
  ): NotificationRow => ({
    id: mkId('a3', 100 + n),
    userId: demo,
    type: 'BOOKING_STATUS',
    title,
    body,
    data: { bookingId },
    readAt: read ? iso(now, hoursAgo - 1) : null,
    createdAt: iso(now, hoursAgo),
  });
  const notifications: NotificationRow[] = [
    notif(
      1,
      'Request received',
      'Your request for Rock Church Lodge is pending review. Nothing is reserved yet.',
      mkId('a2', 1),
      20,
      false,
    ),
    notif(
      2,
      'Booking confirmed',
      'Your request for Simien trekking guide and scout was confirmed.',
      mkId('a2', 2),
      36,
      false,
    ),
    notif(
      3,
      'Request declined',
      'Your request for Meskel Square Suites was declined.',
      mkId('a2', 3),
      100,
      true,
    ),
  ];

  return {
    users,
    sessions: [],
    categories: structuredCloneSafe(categories),
    destinations: structuredCloneSafe(destinations),
    reviews,
    reviewReports: [],
    favorites: [
      { userId: demo, destinationId: mkId('d1', 1), createdAt: iso(now, 48) },
      { userId: demo, destinationId: mkId('d1', 3), createdAt: iso(now, 47) },
    ],
    trips,
    tripItems,
    providers: structuredCloneSafe(providers),
    services: structuredCloneSafe(services),
    bookings,
    notifications,
    deviceTokens: [],
    rateHits: {},
  };
}

function structuredCloneSafe<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}
