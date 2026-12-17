import type {
  BookingDto,
  DestinationDetail,
  DestinationSummary,
  NotificationDto,
  ReviewDto,
  ServiceDetail,
  ServiceSummary,
  TripDetail,
  TripDto,
  TripItemDto,
  UserDto,
} from '../../types/api';
import type {
  BookingRow,
  Db,
  DestinationRow,
  NotificationRow,
  ReviewRow,
  ServiceRow,
  TripItemRow,
  TripRow,
  UserRow,
} from './db';
import { haversineKm } from './geo';

export function ratingStats(
  db: Db,
  destinationId: string,
): { avgRating: number; reviewCount: number } {
  const rs = db.reviews.filter(
    (r) => r.destinationId === destinationId && r.status === 'PUBLISHED',
  );
  if (rs.length === 0) return { avgRating: 0, reviewCount: 0 };
  return {
    avgRating: Math.round((rs.reduce((s, r) => s + r.rating, 0) / rs.length) * 10) / 10,
    reviewCount: rs.length,
  };
}

export function toUser(u: UserRow): UserDto {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    phone: u.phone,
    role: u.role,
    status: u.status,
    emailVerified: !!u.emailVerifiedAt,
    pendingEmail: u.pendingEmail,
    imageUrl: u.imageUrl,
    createdAt: u.createdAt,
  };
}

export function toSummary(
  db: Db,
  d: DestinationRow,
  userId: string | null,
  from?: { lat: number; lng: number },
): DestinationSummary {
  const stats = ratingStats(db, d.id);
  const cats = d.categoryIds
    .map((id) => db.categories.find((c) => c.id === id)?.name)
    .filter((x): x is string => !!x);
  return {
    id: d.id,
    slug: d.slug,
    name: d.name,
    summary: d.summary,
    region: d.region,
    city: d.city,
    coverImageUrl: d.images[0]?.url ?? null,
    ...stats,
    categories: cats,
    latitude: d.latitude,
    longitude: d.longitude,
    isFavorite:
      !!userId && db.favorites.some((f) => f.userId === userId && f.destinationId === d.id),
    ...(from && d.latitude != null && d.longitude != null
      ? {
          distanceKm:
            Math.round(haversineKm(from.lat, from.lng, d.latitude, d.longitude) * 10) / 10,
        }
      : {}),
  };
}

export function toDetail(db: Db, d: DestinationRow, userId: string | null): DestinationDetail {
  return {
    ...toSummary(db, d, userId),
    description: d.description,
    images: d.images,
    attractions: d.attractions,
    bestSeason: d.bestSeason,
    entryFeeNote: d.entryFeeNote,
    openingHoursNote: d.openingHoursNote,
    accessibilityNote: d.accessibilityNote,
    advisoryNote: d.advisoryNote,
    elevationMeters: d.elevationMeters,
    climateNote: d.climateNote,
    etiquetteNote: d.etiquetteNote,
    recommendedDuration: d.recommendedDuration,
    lastVerifiedAt: d.lastVerifiedAt,
  };
}

export function toReview(db: Db, r: ReviewRow, userId: string | null): ReviewDto {
  const author = db.users.find((u) => u.id === r.userId);
  const helpfulIds = r.helpfulUserIds ?? [];
  const verifiedStay = db.bookings.some(
    (b) => b.userId === r.userId && (b.status === 'COMPLETED' || b.status === 'CONFIRMED'),
  );
  return {
    id: r.id,
    destinationId: r.destinationId,
    authorName: author && author.status !== 'DELETED' ? author.name : 'Former traveler',
    rating: r.rating,
    comment: r.comment,
    photos: r.photos ?? [],
    helpfulCount: helpfulIds.length,
    viewerFoundHelpful: !!userId && helpfulIds.includes(userId),
    verifiedStay,
    status: r.status,
    isMine: r.userId === userId,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  };
}

export function toTrip(db: Db, t: TripRow): TripDto {
  return {
    id: t.id,
    title: t.title,
    description: t.description,
    startDate: t.startDate,
    endDate: t.endDate,
    status: t.status,
    itemCount: db.tripItems.filter((i) => i.tripId === t.id).length,
    createdAt: t.createdAt,
  };
}

export function toTripItem(db: Db, i: TripItemRow, trip: TripRow, userId: string): TripItemDto {
  const d = db.destinations.find((x) => x.id === i.destinationId)!;
  return {
    id: i.id,
    tripId: i.tripId,
    destination: { ...toSummary(db, d, userId), available: d.status === 'PUBLISHED' },
    visitDate: i.visitDate,
    startTime: i.startTime,
    endTime: i.endTime,
    notes: i.notes,
    displayOrder: i.displayOrder,
    outOfRange: !!i.visitDate && (i.visitDate < trip.startDate || i.visitDate > trip.endDate),
  };
}

export function toTripDetail(db: Db, t: TripRow, userId: string): TripDetail {
  const items = db.tripItems
    .filter((i) => i.tripId === t.id)
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .map((i) => toTripItem(db, i, t, userId));
  return { ...toTrip(db, t), items };
}

export function toServiceSummary(db: Db, s: ServiceRow): ServiceSummary {
  const p = db.providers.find((x) => x.id === s.providerId)!;
  return {
    id: s.id,
    type: s.type,
    name: s.name,
    summary: s.summary,
    provider: { id: p.id, name: p.name, isVerified: p.isVerified, region: p.region },
    region: p.region,
    priceFromEtb: s.priceFromEtb,
    priceToEtb: s.priceToEtb,
    maxGuests: s.maxGuests,
    coverImageUrl: s.images[0]?.url ?? null,
  };
}

export function toServiceDetail(db: Db, s: ServiceRow): ServiceDetail {
  const p = db.providers.find((x) => x.id === s.providerId)!;
  return {
    ...toServiceSummary(db, s),
    description: s.description,
    phone: p.phone,
    email: p.email,
    website: p.website,
    address: p.address,
    latitude: p.latitude,
    longitude: p.longitude,
    images: s.images,
    details: s.details,
    cancellationNote: s.cancellationNote,
  };
}

export function toBooking(b: BookingRow): BookingDto {
  return {
    id: b.id,
    status: b.status,
    service: b.serviceSnapshot,
    startDate: b.startDate,
    endDate: b.endDate,
    guestCount: b.guestCount,
    contactName: b.contactName,
    contactPhone: b.contactPhone,
    userNote: b.userNote,
    adminNote: b.adminNoteVisibleToUser ? b.adminNote : null,
    tripId: b.tripId,
    createdAt: b.createdAt,
    expiresAt: b.expiresAt,
    history: b.history.map((h) => ({ status: h.status, at: h.at, reason: h.reason })),
  };
}

export function toNotification(n: NotificationRow): NotificationDto {
  return {
    id: n.id,
    type: n.type,
    title: n.title,
    body: n.body,
    data: n.data,
    readAt: n.readAt,
    createdAt: n.createdAt,
  };
}
