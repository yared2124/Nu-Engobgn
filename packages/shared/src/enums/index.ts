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
