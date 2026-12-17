/** All user-visible copy lives here (GR-5). Status wording must never imply a PENDING request is confirmed (FR-BKG-03). */
export const en = {
  common: { retry: 'Try again', cancel: 'Cancel', save: 'Save', loading: 'Loading' },
  status: {
    PENDING: 'Pending review',
    CONFIRMED: 'Confirmed',
    REJECTED: 'Declined',
    CANCELLED: 'Cancelled',
    EXPIRED: 'Expired',
    COMPLETED: 'Completed',
  },
  booking: {
    pendingNote:
      'Your request is waiting for review. Nothing is reserved yet and no payment is needed.',
    submit: 'Send booking request',
  },
  trip: { notBooking: 'Private itinerary. Adding a place does not book anything.' },
  states: {
    emptyTitle: 'Nothing here yet',
    errorTitle: 'We could not load this',
    errorBody: 'Check your connection and try again.',
    offlineTitle: 'You are offline',
    offlineBody: 'Showing saved content where available. Booking and reviews need a connection.',
  },
} as const;
