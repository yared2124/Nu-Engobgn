/**
 * Shared contracts: enums, booking transitions, limits, error codes and validation schemas.
 * This single file replaces the old `@nu/shared` workspace package so the app runs standalone with npm.
 * Imports still use `@nu/shared` (mapped to this file in tsconfig.json and package.json > jest).
 * When you build the backend, keep these definitions identical on both sides.
 */
import { z } from 'zod';

// ───────────── Enums ─────────────
/**
 * Enums are `as const` objects + union types so they work in the API (Prisma enums
 * use the same string values), the mobile app and the admin dashboard.
 */
const values = <T extends Record<string, string>>(o: T) => Object.values(o) as T[keyof T][];

export const Role = {
  TOURIST: 'TOURIST',
  CONTENT_EDITOR: 'CONTENT_EDITOR',
  ADMIN: 'ADMIN',
  SUPER_ADMIN: 'SUPER_ADMIN',
} as const;
export type Role = (typeof Role)[keyof typeof Role];

export const UserStatus = {
  UNVERIFIED: 'UNVERIFIED',
  ACTIVE: 'ACTIVE',
  SUSPENDED: 'SUSPENDED',
  DELETED: 'DELETED',
} as const;
export type UserStatus = (typeof UserStatus)[keyof typeof UserStatus];

export const ContentStatus = {
  DRAFT: 'DRAFT',
  IN_REVIEW: 'IN_REVIEW',
  PUBLISHED: 'PUBLISHED',
  UNPUBLISHED: 'UNPUBLISHED',
  ARCHIVED: 'ARCHIVED',
} as const;
export type ContentStatus = (typeof ContentStatus)[keyof typeof ContentStatus];

export const ServiceType = {
  HOTEL: 'HOTEL',
  TOUR_GUIDE: 'TOUR_GUIDE',
  TOUR_PACKAGE: 'TOUR_PACKAGE',
} as const;
export type ServiceType = (typeof ServiceType)[keyof typeof ServiceType];

export const ReviewStatus = {
  PENDING: 'PENDING',
  PUBLISHED: 'PUBLISHED',
  HIDDEN: 'HIDDEN',
  REMOVED: 'REMOVED',
} as const;
export type ReviewStatus = (typeof ReviewStatus)[keyof typeof ReviewStatus];

export const TripStatus = {
  PLANNED: 'PLANNED',
  IN_PROGRESS: 'IN_PROGRESS',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
} as const;
export type TripStatus = (typeof TripStatus)[keyof typeof TripStatus];

export const BookingStatus = {
  PENDING: 'PENDING',
  CONFIRMED: 'CONFIRMED',
  REJECTED: 'REJECTED',
  CANCELLED: 'CANCELLED',
  EXPIRED: 'EXPIRED',
  COMPLETED: 'COMPLETED',
} as const;
export type BookingStatus = (typeof BookingStatus)[keyof typeof BookingStatus];

export const NotificationType = {
  BOOKING_STATUS: 'BOOKING_STATUS',
  REVIEW_MODERATION: 'REVIEW_MODERATION',
  ACCOUNT_SECURITY: 'ACCOUNT_SECURITY',
  SYSTEM: 'SYSTEM',
} as const;
export type NotificationType = (typeof NotificationType)[keyof typeof NotificationType];

export const DevicePlatform = { ANDROID: 'ANDROID', IOS: 'IOS' } as const;
export type DevicePlatform = (typeof DevicePlatform)[keyof typeof DevicePlatform];

export const ALL_BOOKING_STATUSES = values(BookingStatus);
export const ALL_SERVICE_TYPES = values(ServiceType);

// ───────────── Booking status transitions (SRS 7.2) ─────────────
export type BookingActor = 'USER' | 'ADMIN' | 'SYSTEM';

/** Allowed booking transitions (SRS section 7.2). Enforced by the API; used by clients only to show valid actions. */
export const BOOKING_TRANSITIONS: Record<
  BookingStatus,
  Partial<Record<BookingStatus, BookingActor[]>>
> = {
  PENDING: {
    CONFIRMED: ['ADMIN'],
    REJECTED: ['ADMIN'],
    CANCELLED: ['USER', 'ADMIN'],
    EXPIRED: ['SYSTEM'],
  },
  CONFIRMED: {
    CANCELLED: ['ADMIN'],
    COMPLETED: ['SYSTEM'],
  },
  REJECTED: {},
  CANCELLED: {},
  EXPIRED: {},
  COMPLETED: {},
};

export const TERMINAL_BOOKING_STATUSES: BookingStatus[] = [
  'REJECTED',
  'CANCELLED',
  'EXPIRED',
  'COMPLETED',
];

export function canTransition(
  from: BookingStatus,
  to: BookingStatus,
  actor: BookingActor,
): boolean {
  return BOOKING_TRANSITIONS[from]?.[to]?.includes(actor) ?? false;
}

// ───────────── Limits and constants ─────────────
/** Limits shared by API validation and client forms (SRS sections 5 and 13). */
export const LIMITS = {
  PAGE_SIZE_DEFAULT: 20,
  PAGE_SIZE_MAX: 50,
  PASSWORD_MIN: 10,
  PASSWORD_MAX: 128,
  NAME_MAX: 100,
  TRIP_TITLE_MAX: 100,
  TRIP_DESCRIPTION_MAX: 500,
  TRIP_NOTES_MAX: 500,
  TRIPS_PER_USER: 50,
  ITEMS_PER_TRIP: 100,
  REVIEW_COMMENT_MAX: 1000,
  REVIEW_PHOTOS_MAX: 3,
  BOOKING_NOTE_MAX: 500,
  BOOKING_LEAD_MONTHS_MAX: 18,
  BOOKING_PENDING_EXPIRY_DAYS: 7,
  BOOKING_ADMIN_ALERT_HOURS: 24,
  REJECTION_REASON_MIN: 10,
  IMAGE_MAX_BYTES: 5 * 1024 * 1024,
  OFFLINE_STORAGE_DEFAULT_MB: 400,
} as const;

export const IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const APP_TIME_ZONE = 'Africa/Addis_Ababa';
export const API_PREFIX = 'api/v1';

// ───────────── Error codes ─────────────
/** Stable, machine-readable error codes (SRS section 8.2). Add; never rename or reuse. */
export const ErrorCode = {
  VALIDATION_FAILED: 'VALIDATION_FAILED',
  UNAUTHENTICATED: 'UNAUTHENTICATED',
  TOKEN_EXPIRED: 'TOKEN_EXPIRED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  RATE_LIMITED: 'RATE_LIMITED',
  APP_VERSION_UNSUPPORTED: 'APP_VERSION_UNSUPPORTED',
  EMAIL_ALREADY_REGISTERED: 'EMAIL_ALREADY_REGISTERED',
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  EMAIL_NOT_VERIFIED: 'EMAIL_NOT_VERIFIED',
  ACCOUNT_LOCKED: 'ACCOUNT_LOCKED',
  TRIP_LIMIT_REACHED: 'TRIP_LIMIT_REACHED',
  TRIP_ITEM_OUT_OF_RANGE: 'TRIP_ITEM_OUT_OF_RANGE',
  DESTINATION_NOT_PUBLISHED: 'DESTINATION_NOT_PUBLISHED',
  REVIEW_ALREADY_EXISTS: 'REVIEW_ALREADY_EXISTS',
  SERVICE_NOT_PUBLISHED: 'SERVICE_NOT_PUBLISHED',
  BOOKING_DUPLICATE_ACTIVE: 'BOOKING_DUPLICATE_ACTIVE',
  BOOKING_INVALID_TRANSITION: 'BOOKING_INVALID_TRANSITION',
  BOOKING_CONCURRENT_UPDATE: 'BOOKING_CONCURRENT_UPDATE',
  IDEMPOTENCY_KEY_REQUIRED: 'IDEMPOTENCY_KEY_REQUIRED',
  UPLOAD_INVALID_TYPE: 'UPLOAD_INVALID_TYPE',
  UPLOAD_TOO_LARGE: 'UPLOAD_TOO_LARGE',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
} as const;
export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];

export interface ApiErrorBody {
  error: {
    code: ErrorCode;
    message: string;
    details?: { field?: string; issue: string }[];
    requestId?: string;
  };
}

// ───────────── Validation schemas ─────────────
/** Calendar date without time zone, e.g. 2026-10-14 (SRS GR-6). */
export const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD');
/** Ethiopian numbers in E.164 form, e.g. +251911234567. */
export const phoneE164 = z.string().regex(/^\+251[79]\d{8}$/, 'Use +251 followed by 9 digits');

export const pagination = z.object({
  limit: z.coerce.number().int().min(1).max(LIMITS.PAGE_SIZE_MAX).default(LIMITS.PAGE_SIZE_DEFAULT),
  cursor: z.string().optional(),
});

export const registerSchema = z.object({
  name: z.string().trim().min(1).max(LIMITS.NAME_MAX),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(LIMITS.PASSWORD_MIN).max(LIMITS.PASSWORD_MAX),
  acceptedTerms: z.literal(true, {
    errorMap: () => ({ message: 'You must accept the Terms and Privacy Policy' }),
  }),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1).max(LIMITS.PASSWORD_MAX),
});

export const googleAuthSchema = z.object({
  idToken: z.string().min(1).optional(),
  accessToken: z.string().min(1).optional(),
  email: z.string().trim().toLowerCase().email(),
  name: z.string().trim().min(1).max(LIMITS.NAME_MAX),
  imageUrl: z.string().url().nullable().optional(),
});

export const createTripSchema = z
  .object({
    title: z.string().trim().min(1).max(LIMITS.TRIP_TITLE_MAX),
    description: z.string().trim().max(LIMITS.TRIP_DESCRIPTION_MAX).optional(),
    startDate: dateOnly,
    endDate: dateOnly,
  })
  .refine((t) => t.endDate >= t.startDate, {
    path: ['endDate'],
    message: 'End date cannot be before start date',
  });

export const createTripItemSchema = z
  .object({
    destinationId: z.string().uuid(),
    visitDate: dateOnly.optional(),
    startTime: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:mm')
      .optional(),
    endTime: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:mm')
      .optional(),
    notes: z.string().trim().max(LIMITS.TRIP_NOTES_MAX).optional(),
  })
  .refine((i) => !i.startTime || !i.endTime || i.startTime < i.endTime, {
    path: ['endTime'],
    message: 'End time must be after start time',
  });

export const createReviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(LIMITS.REVIEW_COMMENT_MAX).optional(),
  photos: z.array(z.string().trim().min(1).max(2048)).max(LIMITS.REVIEW_PHOTOS_MAX).optional(),
});

export const createBookingSchema = z
  .object({
    serviceId: z.string().uuid(),
    startDate: dateOnly,
    endDate: dateOnly.optional(),
    guestCount: z.number().int().min(1),
    contactName: z.string().trim().min(1).max(LIMITS.NAME_MAX),
    contactPhone: phoneE164,
    userNote: z.string().trim().max(LIMITS.BOOKING_NOTE_MAX).optional(),
    tripId: z.string().uuid().optional(),
  })
  .refine((b) => !b.endDate || b.endDate >= b.startDate, {
    path: ['endDate'],
    message: 'End date cannot be before start date',
  });

export const rejectBookingSchema = z.object({
  reason: z.string().trim().min(LIMITS.REJECTION_REASON_MIN).max(500),
  shareWithUser: z.boolean().default(true),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type GoogleAuthInput = z.infer<typeof googleAuthSchema>;
export type CreateTripInput = z.infer<typeof createTripSchema>;
export type CreateTripItemInput = z.infer<typeof createTripItemSchema>;
export type CreateReviewInput = z.infer<typeof createReviewSchema>;
export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export type RejectBookingInput = z.infer<typeof rejectBookingSchema>;
