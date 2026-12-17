import type { BookingStatus } from './index';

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
