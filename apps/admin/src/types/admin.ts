import type {
  BookingActor,
  BookingStatus,
  ContentStatus,
  ReviewStatus,
  Role,
  ServiceType,
  UserStatus,
} from '@nu/shared';

export interface AdminDestinationImage {
  id: string;
  url: string;
  caption: string;
  isCover: boolean;
}

export interface AdminDestination {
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
  categories: string[];
  images: AdminDestinationImage[];
  bestSeason: string | null;
  entryFeeNote: string | null;
  openingHoursNote: string | null;
  accessibilityNote: string | null;
  advisoryNote: string | null;
  elevationMeters?: number | null;
  climateNote?: string | null;
  etiquetteNote?: string | null;
  recommendedDuration?: string | null;
  lastVerifiedAt: string | null;
  avgRating: number;
  reviewCount: number;
  publishedAt: string | null;
  updatedAt: string;
}

export type ServiceDetailUnion =
  | {
      kind: 'HOTEL';
      starRating: number | null;
      amenities: string[];
      checkInTime: string | null;
      checkOutTime: string | null;
    }
  | { kind: 'TOUR_GUIDE'; languages: string[]; licenseNo: string | null; specialties: string[] }
  | { kind: 'TOUR_PACKAGE'; durationDays: number; inclusions: string[]; exclusions: string[] };

export interface AdminService {
  id: string;
  providerId: string;
  type: ServiceType;
  name: string;
  description: string;
  priceFromEtb: number | null;
  priceToEtb: number | null;
  maxGuests: number;
  status: ContentStatus;
  details: ServiceDetailUnion;
}

export interface AdminProvider {
  id: string;
  name: string;
  description: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  region: string;
  address: string | null;
  isVerified: boolean;
  verifiedAt: string | null;
  status: ContentStatus;
  primaryType: ServiceType;
  services: AdminService[];
}

export interface BookingHistoryItem {
  id: string;
  fromStatus: BookingStatus | null;
  toStatus: BookingStatus;
  actor: BookingActor;
  actorName: string;
  reason: string | null;
  createdAt: string;
}

export interface AdminBooking {
  id: string;
  code: string;
  userId: string;
  userName: string;
  userEmail: string;
  serviceId: string;
  serviceName: string;
  providerName: string;
  serviceType: ServiceType;
  priceFromEtb: number | null;
  priceToEtb: number | null;
  startDate: string;
  endDate: string | null;
  guestCount: number;
  contactName: string;
  contactPhone: string;
  userNote: string | null;
  adminNote: string | null;
  adminNoteVisibleToUser: boolean;
  status: BookingStatus;
  expiresAt: string;
  createdAt: string;
  decidedAt: string | null;
  version: number;
  history: BookingHistoryItem[];
}

export interface AdminReviewReport {
  id: string;
  reporterName: string;
  reason: string;
  status: 'OPEN' | 'RESOLVED' | 'DISMISSED';
  createdAt: string;
}

export interface AdminReview {
  id: string;
  destinationId: string;
  destinationName: string;
  destinationImage: string | null;
  userId: string;
  authorName: string;
  authorEmail: string;
  rating: number;
  comment: string | null;
  photos?: string[];
  helpfulCount?: number;
  verifiedStay?: boolean;
  status: ReviewStatus;
  moderationReason: string | null;
  reports: AdminReviewReport[];
  createdAt: string;
  updatedAt: string;
}

export type AdminPermission =
  | 'manage_destinations'
  | 'manage_providers'
  | 'approve_bookings'
  | 'moderate_reviews'
  | 'manage_users'
  | 'view_audit_log'
  | 'edit_settings';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  status: UserStatus;
  emailVerified: boolean;
  mfaEnabled: boolean;
  permissions?: AdminPermission[];
  lastLoginAt: string | null;
  createdAt: string;
}

export interface AdminOperationalSettings {
  slaAlertHours: number;
  pendingExpiryDays: number;
  rejectionReasonMin: number;
  bookingLeadMonthsMax: number;
  emailAlertsOnOverdue: boolean;
  emailAlertsOnFlaggedReview: boolean;
  autoRefreshOnFocus: boolean;
}

export interface AdminAuditLog {
  id: string;
  actorId: string | null;
  actorName: string;
  actorEmail: string;
  action: string;
  entityType:
    'Destination' | 'Provider' | 'Service' | 'Booking' | 'Review' | 'User' | 'Session' | 'Settings';
  entityId: string;
  summary: Record<string, unknown>;
  ip: string;
  createdAt: string;
}

export interface PublishChecklistItem {
  key: 'name' | 'coordinates' | 'images' | 'openingHours' | 'fees' | 'advisory';
  label: string;
  passed: boolean;
  detail: string;
}

export interface AdminStoreState {
  currentAdminId: string;
  mfaVerified: boolean;
  destinations: AdminDestination[];
  providers: AdminProvider[];
  bookings: AdminBooking[];
  reviews: AdminReview[];
  users: AdminUser[];
  auditLogs: AdminAuditLog[];
}
