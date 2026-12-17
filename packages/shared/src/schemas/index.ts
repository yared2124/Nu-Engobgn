import { z } from 'zod';
import { LIMITS } from '../constants';

/** Calendar date without time zone, e.g. 2026-10-14 (SRS GR-6). */
export const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD');
const timeOfDay = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:mm');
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
