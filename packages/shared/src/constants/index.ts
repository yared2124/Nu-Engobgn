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
