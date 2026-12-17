/**
 * Response shapes of the REST API (SRS section 8). The mock server in src/data returns exactly these,
 * so replacing it with the real backend requires no screen changes. Move to packages/shared when the API is built.
 */
import type {
  BookingStatus,
  NotificationType,
  ReviewStatus,
  Role,
  ServiceType,
  TripStatus,
  UserStatus,
} from '@nu/shared';

export interface Page<T> {
  items: T[];
  nextCursor: string | null;
  total: number;
}

export interface UserDto {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  role: Role;
  status: UserStatus;
  emailVerified: boolean;
  pendingEmail: string | null;
  imageUrl: string | null;
  createdAt: string;
}
export interface AuthResult {
  user: UserDto;
  accessToken: string;
  refreshToken: string;
}
export interface Preferences {
  bookingUpdates: true; // always on
  promotions: boolean;
}

export interface CategoryDto {
  id: string;
  name: string;
  slug: string;
}
export interface ImageDto {
  url: string;
  caption: string | null;
  alt: string | null;
}
export interface AttractionDto {
  id: string;
  name: string;
  description: string | null;
  latitude: number | null;
  longitude: number | null;
}
export interface DestinationSummary {
  id: string;
  slug: string;
  name: string;
  summary: string;
  region: string;
  city: string | null;
  coverImageUrl: string | null;
  avgRating: number;
  reviewCount: number;
  categories: string[]; // category names
  latitude: number | null;
  longitude: number | null;
  isFavorite: boolean;
  distanceKm?: number;
}
export interface DestinationDetail extends DestinationSummary {
  description: string;
  images: ImageDto[];
  attractions: AttractionDto[];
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
}

export interface ReviewDto {
  id: string;
  destinationId: string;
  authorName: string;
  rating: number;
  comment: string | null;
  photos: string[];
  helpfulCount: number;
  viewerFoundHelpful: boolean;
  verifiedStay: boolean;
  status: ReviewStatus;
  isMine: boolean;
  createdAt: string;
  updatedAt: string;
}
export interface ReviewList extends Page<ReviewDto> {
  avgRating: number;
  reviewCount: number;
}

export interface TripDto {
  id: string;
  title: string;
  description: string | null;
  startDate: string; // YYYY-MM-DD
  endDate: string;
  status: TripStatus;
  itemCount: number;
  createdAt: string;
}
export interface TripItemDto {
  id: string;
  tripId: string;
  destination: DestinationSummary & { available: boolean };
  visitDate: string | null;
  startTime: string | null;
  endTime: string | null;
  notes: string | null;
  displayOrder: number;
  outOfRange: boolean;
}
export interface TripDetail extends TripDto {
  items: TripItemDto[];
}

export interface ProviderDto {
  id: string;
  name: string;
  isVerified: boolean;
  region: string;
}
export interface ServiceSummary {
  id: string;
  type: ServiceType;
  name: string;
  summary: string;
  provider: ProviderDto;
  region: string;
  priceFromEtb: number | null;
  priceToEtb: number | null;
  maxGuests: number;
  coverImageUrl: string | null;
}
export type ServiceDetails =
  | {
      kind: 'HOTEL';
      starRating: number | null;
      amenities: string[];
      checkInTime: string | null;
      checkOutTime: string | null;
    }
  | { kind: 'TOUR_GUIDE'; languages: string[]; licenseNo: string | null; specialties: string[] }
  | {
      kind: 'TOUR_PACKAGE';
      durationDays: number;
      inclusions: string[];
      exclusions: string[];
      itinerary: { day: number; title: string }[];
    };
export interface ServiceDetail extends ServiceSummary {
  description: string;
  phone: string | null;
  email: string | null;
  website: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  images: ImageDto[];
  details: ServiceDetails;
  cancellationNote: string;
}

export interface BookingHistoryEntry {
  status: BookingStatus;
  at: string;
  reason: string | null;
}
export interface BookingDto {
  id: string;
  status: BookingStatus;
  service: {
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
  adminNote: string | null; // only when the admin marked it visible
  tripId: string | null;
  createdAt: string;
  expiresAt: string;
  history: BookingHistoryEntry[];
}

export interface NotificationDto {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  data: { bookingId?: string } | null;
  readAt: string | null;
  createdAt: string;
}

export interface UserExport {
  exportedAt: string;
  user: UserDto;
  favorites: string[];
  trips: TripDetail[];
  bookings: BookingDto[];
  reviews: ReviewDto[];
}
