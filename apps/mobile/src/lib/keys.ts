/** React Query keys. User-specific caches include the user id so one account never sees another's data on a shared device. */
export const GUEST = 'guest';
export const keys = {
  me: ['me'] as const,
  categories: ['categories'] as const,
  regions: ['regions'] as const,
  destinations: (uid: string, params: unknown) => ['destinations', uid, 'list', params] as const,
  destination: (uid: string, id: string) => ['destinations', uid, 'detail', id] as const,
  nearby: (uid: string, id: string) => ['destinations', uid, 'nearby', id] as const,
  favorites: ['favorites'] as const,
  reviews: (destinationId: string) => ['reviews', destinationId] as const,
  trips: ['trips'] as const,
  trip: (id: string) => ['trips', 'detail', id] as const,
  services: (params: unknown) => ['services', 'list', params] as const,
  service: (id: string) => ['services', 'detail', id] as const,
  bookings: ['bookings'] as const,
  booking: (id: string) => ['bookings', 'detail', id] as const,
  notifications: ['notifications'] as const,
  unread: ['notifications', 'unread'] as const,
};
/** Keys whose data is safe to persist for offline reading and shared by all users. */
export const PERSISTED_ROOTS = ['categories', 'regions', 'destinations', 'services'];
