import type {
  BookingStatus,
  ContentStatus,
  NotificationType,
  ReviewStatus,
  Role,
  ServiceType,
  TripStatus,
  UserStatus,
} from '@nu/shared';
import type { ImageDto, ServiceDetails } from '../../types/api';

/** Persistence port: AsyncStorage in the app, memory in tests. */
export interface StorageAdapter {
  load(): Promise<string | null>;
  save(value: string): Promise<void>;
  clear(): Promise<void>;
}
export function memoryStorage(): StorageAdapter {
  let v: string | null = null;
  return {
    load: async () => v,
    save: async (s) => void (v = s),
    clear: async () => void (v = null),
  };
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
  images: ImageDto[];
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
  createdAt: string;
  updatedAt: string;
}
export interface ReviewReportRow {
  id: string;
  reviewId: string;
  reporterId: string;
  reason: string;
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
  region: string;
  isVerified: boolean;
  phone: string | null;
  email: string | null;
  website: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  status: ContentStatus;
}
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
  images: ImageDto[];
  details: ServiceDetails;
  cancellationNote: string;
}
export interface BookingRow {
  id: string;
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
  history: {
    status: BookingStatus;
    at: string;
    reason: string | null;
    actor: 'USER' | 'ADMIN' | 'SYSTEM';
  }[];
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

export interface Db {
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
  rateHits: Record<string, number[]>;
}
