import type {
  BookingActor,
  BookingStatus,
  ContentStatus,
  NotificationType,
  ReviewStatus,
  Role,
  ServiceType,
  TripStatus,
  UserStatus,
} from '@nu/shared';

export interface ImageRecord {
  id: string;
  url: string; // external URL or relative '/uploads/<filename>'
  caption: string | null;
  alt: string | null;
  isCover?: boolean;
}

export interface UserRow {
  id: string;
  email: string;
  passwordHash: string;
  role: Role;
  status: UserStatus;
  name: string;
  phone: string | null;
  imageUrl: string | null;
  emailVerifiedAt: string | null;
  pendingEmail: string | null;
  verifyCode: string | null;
  resetCode: string | null;
  failedLogins: number;
  lockedUntil: number | null;
  promotions: boolean;
  mfaEnabled: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface SessionRow {
  id: string;
  userId: string;
  familyId: string;
  nonce: string;
  expiresAt: number;
  revokedAt: number | null;
}

export interface CategoryRow {
  id: string;
  name: string;
  slug: string;
}

export interface AttractionRow {
  id: string;
  name: string;
  description: string | null;
  latitude: number | null;
  longitude: number | null;
}

export interface DestinationRow {
  id: string;
  slug: string;
  name: string;
  summary: string;
  description: string;
  region: string;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
  status: ContentStatus;
  categoryIds: string[];
  images: ImageRecord[];
  attractions: AttractionRow[];
  bestSeason: string | null;
  entryFeeNote: string | null;
  openingHoursNote: string | null;
  accessibilityNote: string | null;
  advisoryNote: string | null;
  elevationMeters: number | null;
  climateNote: string | null;
  etiquetteNote: string | null;
  recommendedDuration: string | null;
  lastVerifiedAt: string | null;
  publishedAt: string | null;
  updatedAt: string;
}

export interface ReviewRow {
  id: string;
  userId: string;
  destinationId: string;
  rating: number;
  comment: string | null;
  photos?: string[];
  helpfulUserIds?: string[];
  status: ReviewStatus;
  moderationReason: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewReportRow {
  id: string;
  reviewId: string;
  reporterId: string;
  reason: string;
  status: 'OPEN' | 'RESOLVED' | 'DISMISSED';
  createdAt: string;
}

export interface FavoriteRow {
  userId: string;
  destinationId: string;
  createdAt: string;
}

export interface TripRow {
  id: string;
  userId: string;
  title: string;
  description: string | null;
  startDate: string;
  endDate: string;
  status: TripStatus;
  createdAt: string;
  updatedAt: string;
}

export interface TripItemRow {
  id: string;
  tripId: string;
  destinationId: string;
  visitDate: string | null;
  startTime: string | null;
  endTime: string | null;
  notes: string | null;
  displayOrder: number;
}

export interface ProviderRow {
  id: string;
  name: string;
  description: string | null;
  region: string;
  isVerified: boolean;
  verifiedAt: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  status: ContentStatus;
  primaryType: ServiceType;
}

export type ServiceDetails =
  | {
      kind: 'HOTEL';
      starRating: number | null;
      amenities: string[];
      checkInTime: string | null;
      checkOutTime: string | null;
    }
  | {
      kind: 'TOUR_GUIDE';
      languages: string[];
      licenseNo: string | null;
      specialties: string[];
    }
  | {
      kind: 'TOUR_PACKAGE';
      durationDays: number;
      inclusions: string[];
      exclusions: string[];
      itinerary: { day: number; title: string }[];
    };

export interface ServiceRow {
  id: string;
  providerId: string;
  type: ServiceType;
  name: string;
  summary: string;
  description: string;
  priceFromEtb: number | null;
  priceToEtb: number | null;
  maxGuests: number;
  status: ContentStatus;
  images: ImageRecord[];
  details: ServiceDetails;
  cancellationNote: string;
}

export interface BookingHistoryRow {
  id: string;
  fromStatus: BookingStatus | null;
  toStatus: BookingStatus;
  actor: BookingActor;
  actorName: string;
  reason: string | null;
  createdAt: string;
}

export interface BookingRow {
  id: string;
  code: string;
  userId: string;
  serviceId: string;
  tripId: string | null;
  serviceSnapshot: {
    id: string;
    name: string;
    type: ServiceType;
    providerName: string;
    priceFromEtb: number | null;
    priceToEtb: number | null;
  };
  startDate: string;
  endDate: string | null;
  guestCount: number;
  contactName: string;
  contactPhone: string;
  userNote: string | null;
  adminNote: string | null;
  adminNoteVisibleToUser: boolean;
  status: BookingStatus;
  idempotencyKey: string;
  version: number;
  expiresAt: string;
  createdAt: string;
  decidedAt: string | null;
  history: BookingHistoryRow[];
}

export interface NotificationRow {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  data: { bookingId?: string } | null;
  readAt: string | null;
  createdAt: string;
}

export interface DeviceTokenRow {
  userId: string;
  token: string;
  platform: 'ANDROID' | 'IOS';
}

export interface AuditLogRow {
  id: string;
  actorId: string | null;
  actorName: string;
  actorEmail: string;
  action: string;
  entityType: 'Destination' | 'Provider' | 'Service' | 'Booking' | 'Review' | 'User' | 'Session';
  entityId: string;
  summary: Record<string, unknown>;
  ip: string;
  createdAt: string;
}

export interface SharedDb {
  currentAdminId: string;
  mfaVerified: boolean;
  bookingSeq: number;
  users: UserRow[];
  sessions: SessionRow[];
  categories: CategoryRow[];
  destinations: DestinationRow[];
  reviews: ReviewRow[];
  reviewReports: ReviewReportRow[];
  favorites: FavoriteRow[];
  trips: TripRow[];
  tripItems: TripItemRow[];
  providers: ProviderRow[];
  services: ServiceRow[];
  bookings: BookingRow[];
  notifications: NotificationRow[];
  deviceTokens: DeviceTokenRow[];
  auditLogs: AuditLogRow[];
  rateHits: Record<string, number[]>;
}
