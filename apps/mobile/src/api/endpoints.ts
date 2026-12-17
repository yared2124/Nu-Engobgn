/**
 * Every network call the app makes, one function per REST endpoint (SRS section 8.3).
 * This file is the contract with the backend: when the real API is ready, compare each path and shape here.
 */
import {
  ErrorCode,
  IMAGE_MIME_TYPES,
  LIMITS,
  type ApiErrorBody,
  type CreateBookingInput,
  type CreateReviewInput,
  type CreateTripInput,
  type CreateTripItemInput,
  type GoogleAuthInput,
  type LoginInput,
  type RegisterInput,
} from '@nu/shared';
import type {
  AuthResult,
  BookingDto,
  CategoryDto,
  DestinationDetail,
  DestinationSummary,
  NotificationDto,
  Page,
  Preferences,
  ReviewDto,
  ReviewList,
  ServiceDetail,
  ServiceSummary,
  TripDetail,
  TripDto,
  TripItemDto,
  UserDto,
  UserExport,
} from '../types/api';
import { API_URL, APP_VERSION, USE_MOCK } from '../config';
import { ApiError, NETWORK_OFFLINE, request } from './client';
import { clearTokens, getAccessToken, getRefreshToken, setTokens } from './tokenStore';

export interface DestinationQuery {
  q?: string;
  category?: string;
  region?: string;
  minRating?: number;
  sort?: 'relevance' | 'name' | 'rating' | 'newest' | 'distance';
  lat?: number;
  lng?: number;
  limit?: number;
  cursor?: string;
}
export interface ServiceQuery {
  type?: string;
  region?: string;
  priceBand?: 'low' | 'mid' | 'high';
  q?: string;
  limit?: number;
  cursor?: string;
}

export const api = {
  auth: {
    async register(input: RegisterInput) {
      const r = await request<AuthResult>('POST', '/auth/register', { body: input, auth: 'none' });
      await setTokens(r.accessToken, r.refreshToken);
      return r.user;
    },
    async login(input: LoginInput) {
      const r = await request<AuthResult>('POST', '/auth/login', { body: input, auth: 'none' });
      await setTokens(r.accessToken, r.refreshToken);
      return r.user;
    },
    async google(input: GoogleAuthInput) {
      const r = await request<AuthResult>('POST', '/auth/google', { body: input, auth: 'none' });
      await setTokens(r.accessToken, r.refreshToken);
      return r.user;
    },
    async logout() {
      const refreshToken = await getRefreshToken();
      try {
        if (refreshToken)
          await request<void>('POST', '/auth/logout', { body: { refreshToken }, auth: 'none' });
      } finally {
        await clearTokens();
      }
    },
    logoutAll: () => request<void>('POST', '/auth/logout-all', { auth: 'required' }),
    verifyEmail: (code: string) =>
      request<{ user: UserDto }>('POST', '/auth/verify-email', {
        body: { code },
        auth: 'required',
      }),
    resendVerification: () =>
      request<{ sent: boolean }>('POST', '/auth/resend-verification', { auth: 'required' }),
    forgotPassword: (email: string) =>
      request<{ ok: true }>('POST', '/auth/forgot-password', { body: { email }, auth: 'none' }),
    resetPassword: (input: { email: string; code: string; newPassword: string }) =>
      request<{ ok: true }>('POST', '/auth/reset-password', { body: input, auth: 'none' }),
  },
  users: {
    me: () => request<UserDto>('GET', '/users/me', { auth: 'required' }),
    updateMe: (b: { name?: string; phone?: string | null; imageUrl?: string | null }) =>
      request<UserDto>('PATCH', '/users/me', { body: b, auth: 'required' }),
    async uploadAvatar(file: {
      uri: string;
      mimeType: string;
      filename: string;
      sizeBytes?: number;
    }): Promise<UserDto> {
      const cleanMime = file.mimeType.toLowerCase().split(';')[0]?.trim() ?? '';
      if (!(IMAGE_MIME_TYPES as readonly string[]).includes(cleanMime)) {
        throw new ApiError(
          400,
          ErrorCode.UPLOAD_INVALID_TYPE,
          'Please choose a JPEG, PNG, or WebP image.',
        );
      }
      if (file.sizeBytes != null && file.sizeBytes > LIMITS.IMAGE_MAX_BYTES) {
        const maxMb = Math.round(LIMITS.IMAGE_MAX_BYTES / (1024 * 1024));
        throw new ApiError(
          413,
          ErrorCode.UPLOAD_TOO_LARGE,
          `Image must be ${maxMb} MB or smaller.`,
        );
      }
      if (USE_MOCK) {
        return request<UserDto>('PATCH', '/users/me', {
          body: { imageUrl: file.uri },
          auth: 'required',
        });
      }
      const token = await getAccessToken();
      const form = new FormData();
      form.append('file', {
        uri: file.uri,
        name: file.filename,
        type: cleanMime,
      } as unknown as Blob);
      let res: Response;
      try {
        res = await fetch(`${API_URL}/users/me/avatar`, {
          method: 'POST',
          headers: {
            Accept: 'application/json',
            'X-App-Version': APP_VERSION,
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: form,
        });
      } catch {
        throw new ApiError(0, NETWORK_OFFLINE, 'You appear to be offline.');
      }
      const text = await res.text();
      const body = text ? (JSON.parse(text) as unknown) : null;
      if (res.status >= 200 && res.status < 300) return body as UserDto;
      const err = (body as ApiErrorBody | null)?.error;
      throw new ApiError(
        res.status,
        err?.code ?? 'UNKNOWN',
        err?.message ?? 'Could not upload profile photo.',
        err?.details,
        err?.requestId,
      );
    },
    changeEmail: (b: { newEmail: string; password: string }) =>
      request<UserDto>('POST', '/users/me/email', { body: b, auth: 'required' }),
    preferences: () => request<Preferences>('GET', '/users/me/preferences', { auth: 'required' }),
    updatePreferences: (b: { promotions: boolean }) =>
      request<Preferences>('PUT', '/users/me/preferences', { body: b, auth: 'required' }),
    addDeviceToken: (b: { token: string; platform: 'ANDROID' | 'IOS' }) =>
      request<void>('POST', '/users/me/device-tokens', { body: b, auth: 'required' }),
    removeDeviceToken: (token: string) =>
      request<void>('DELETE', '/users/me/device-tokens', { body: { token }, auth: 'required' }),
    export: () => request<UserExport>('GET', '/users/me/export', { auth: 'required' }),
    async deleteAccount(password: string) {
      await request<void>('DELETE', '/users/me', { body: { password }, auth: 'required' });
      await clearTokens();
    },
  },
  catalog: {
    categories: () => request<CategoryDto[]>('GET', '/categories'),
    regions: () => request<string[]>('GET', '/regions'),
    destinations: (q: DestinationQuery) =>
      request<Page<DestinationSummary>>('GET', '/destinations', { query: { ...q } }),
    destination: (id: string) => request<DestinationDetail>('GET', `/destinations/${id}`),
    nearby: (id: string) => request<DestinationSummary[]>('GET', `/destinations/${id}/nearby`),
  },
  favorites: {
    list: (cursor?: string) =>
      request<Page<DestinationSummary>>('GET', '/users/me/favorites', {
        query: { cursor, limit: 50 },
        auth: 'required',
      }),
    add: (destinationId: string) =>
      request<void>('PUT', `/users/me/favorites/${destinationId}`, { auth: 'required' }),
    remove: (destinationId: string) =>
      request<void>('DELETE', `/users/me/favorites/${destinationId}`, { auth: 'required' }),
  },
  reviews: {
    list: (destinationId: string, cursor?: string) =>
      request<ReviewList>('GET', `/destinations/${destinationId}/reviews`, {
        query: { cursor, limit: 10 },
      }),
    create: (destinationId: string, b: CreateReviewInput) =>
      request<ReviewDto>('POST', `/destinations/${destinationId}/reviews`, {
        body: b,
        auth: 'required',
      }),
    update: (id: string, b: Partial<CreateReviewInput>) =>
      request<ReviewDto>('PATCH', `/reviews/${id}`, { body: b, auth: 'required' }),
    remove: (id: string) => request<void>('DELETE', `/reviews/${id}`, { auth: 'required' }),
    report: (id: string, reason: string) =>
      request<{ reported: true }>('POST', `/reviews/${id}/report`, {
        body: { reason },
        auth: 'required',
      }),
    toggleHelpful: (id: string) =>
      request<{ helpfulCount: number; viewerFoundHelpful: boolean }>(
        'POST',
        `/reviews/${id}/helpful`,
        { auth: 'required' },
      ),
  },
  trips: {
    list: () => request<Page<TripDto>>('GET', '/trips', { query: { limit: 50 }, auth: 'required' }),
    get: (id: string) => request<TripDetail>('GET', `/trips/${id}`, { auth: 'required' }),
    create: (b: CreateTripInput) =>
      request<TripDetail>('POST', '/trips', { body: b, auth: 'required' }),
    update: (id: string, b: Partial<CreateTripInput> & { status?: TripDto['status'] }) =>
      request<TripDetail>('PATCH', `/trips/${id}`, { body: b, auth: 'required' }),
    remove: (id: string) => request<void>('DELETE', `/trips/${id}`, { auth: 'required' }),
    addItem: (id: string, b: CreateTripItemInput) =>
      request<TripItemDto>('POST', `/trips/${id}/items`, { body: b, auth: 'required' }),
    updateItem: (
      id: string,
      itemId: string,
      b: {
        visitDate?: string | null;
        startTime?: string | null;
        endTime?: string | null;
        notes?: string | null;
      },
    ) =>
      request<TripItemDto>('PATCH', `/trips/${id}/items/${itemId}`, { body: b, auth: 'required' }),
    removeItem: (id: string, itemId: string) =>
      request<void>('DELETE', `/trips/${id}/items/${itemId}`, { auth: 'required' }),
    reorder: (id: string, itemIds: string[]) =>
      request<TripDetail>('PUT', `/trips/${id}/items/order`, {
        body: { itemIds },
        auth: 'required',
      }),
  },
  services: {
    list: (q: ServiceQuery) =>
      request<Page<ServiceSummary>>('GET', '/services', { query: { ...q } }),
    get: (id: string) => request<ServiceDetail>('GET', `/services/${id}`),
  },
  bookings: {
    create: (b: CreateBookingInput, idempotencyKey: string) =>
      request<BookingDto>('POST', '/bookings', { body: b, auth: 'required', idempotencyKey }),
    list: (status?: string) =>
      request<Page<BookingDto>>('GET', '/bookings/me', {
        query: { status, limit: 50 },
        auth: 'required',
      }),
    get: (id: string) => request<BookingDto>('GET', `/bookings/${id}`, { auth: 'required' }),
    cancel: (id: string) =>
      request<BookingDto>('POST', `/bookings/${id}/cancel`, { auth: 'required' }),
  },
  notifications: {
    list: (cursor?: string) =>
      request<Page<NotificationDto>>('GET', '/notifications', {
        query: { cursor, limit: 30 },
        auth: 'required',
      }),
    unreadCount: () =>
      request<{ count: number }>('GET', '/notifications/unread-count', { auth: 'required' }),
    markRead: (id: string) =>
      request<NotificationDto>('PATCH', `/notifications/${id}/read`, { auth: 'required' }),
    markAllRead: () => request<void>('POST', '/notifications/read-all', { auth: 'required' }),
  },
  /** MOCK ONLY: stands in for the admin dashboard and background jobs. Not part of the real API. */
  dev: {
    confirm: (id: string) =>
      request<BookingDto>('POST', `/__dev/bookings/${id}/confirm`, { body: {}, auth: 'none' }),
    reject: (id: string) =>
      request<BookingDto>('POST', `/__dev/bookings/${id}/reject`, { body: {}, auth: 'none' }),
    adminCancel: (id: string) =>
      request<BookingDto>('POST', `/__dev/bookings/${id}/cancel`, { auth: 'none' }),
    expire: (id: string) =>
      request<BookingDto>('POST', `/__dev/bookings/${id}/expire`, { auth: 'none' }),
    pendingReviews: () =>
      request<{ id: string; rating: number; comment: string | null; destination: string }[]>(
        'GET',
        '/__dev/reviews/pending',
        { auth: 'none' },
      ),
    publishReview: (id: string) =>
      request<void>('POST', `/__dev/reviews/${id}/publish`, { auth: 'none' }),
  },
};
