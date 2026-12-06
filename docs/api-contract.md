# API contract (derived from the working mobile app)

The mobile app already runs against a mock server in `apps/mobile/src/data/mockServer`. It answers the exact routes, status codes and JSON below, and 23 tests (`mockServer.spec.ts`) pin the behaviour. Build the NestJS API to satisfy this document and the same tests can be pointed at it.

Source of truth for shapes: `apps/mobile/src/types/api.ts` (move to `packages/shared` when the API is built). Source of truth for calls: `apps/mobile/src/api/endpoints.ts`. Validation rules: `packages/shared/src/schemas`.

## Conventions
- Base path `/api/v1`. JSON only. Dates are `YYYY-MM-DD` (no time zone); timestamps are ISO-8601 UTC.
- Auth: `Authorization: Bearer <accessToken>`. Access token 15 min; refresh token 30 days, rotated on every refresh; reuse of an old refresh token revokes the whole session family.
- **auth column:** `none` = no token; `optional` = works for guests, adds user-specific fields (such as `isFavorite`) when a token is sent; `required` = 401 without a valid token.
- Expired access token returns `401` with code `TOKEN_EXPIRED` (the app refreshes and retries once).
- Lists return `{ items, nextCursor, total }`. Query `limit` (1-50, default 20) and `cursor` (opaque string).
- Error body: `{ "error": { "code", "message", "details": [{ "field", "issue" }], "requestId" } }`. Codes live in `packages/shared/src/errors`.
- **Ownership:** another user's trip, booking, review or notification must look like a missing one: `404`, never `403`.
- Unpublished or draft destinations and services: `404` for everyone except admins.
- Rate limits return `429` (`RATE_LIMITED`; `ACCOUNT_LOCKED` after 5 failed logins in a row, locked 15 min).
- `POST /bookings` requires an `Idempotency-Key` header; a repeat with the same key returns the original booking (`200`).

## Routes (52)
| Method and path | Auth | Request | Success response | Notable errors |
|---|---|---|---|---|
| POST `/auth/register` | none | `{name,email,password,acceptedTerms:true}` | 201 `AuthResult` (user is UNVERIFIED) | 400 validation, 409 `EMAIL_ALREADY_REGISTERED` |
| POST `/auth/login` | none | `{email,password}` | 200 `AuthResult` | 401 `INVALID_CREDENTIALS`, 429 `ACCOUNT_LOCKED`, 403 suspended |
| POST `/auth/refresh` | none | `{refreshToken}` | 200 `AuthResult` | 401 (reuse revokes family) |
| POST `/auth/logout` | none | `{refreshToken}` | 204 | |
| POST `/auth/logout-all` | required | | 204 | |
| POST `/auth/verify-email` | required | `{code}` (6 digits) | 200 `{user}`; also applies a pending email change | 400 wrong code |
| POST `/auth/resend-verification` | required | | 200 `{sent}` | 429 |
| POST `/auth/forgot-password` | none | `{email}` | 200 `{ok:true}` always (never reveals if the email exists) | |
| POST `/auth/reset-password` | none | `{email,code,newPassword}` | 200 `{ok:true}`; revokes all sessions | 400 bad code |
| GET `/users/me` | required | | `UserDto` | |
| PATCH `/users/me` | required | `{name?,phone?\|null}` (+251 E.164) | `UserDto` | 400 |
| POST `/users/me/email` | required | `{newEmail,password}` | `UserDto` (`pendingEmail` set, code sent) | 401, 409 |
| GET / PUT `/users/me/preferences` | required | PUT `{promotions}` | `{bookingUpdates:true,promotions}` | |
| POST `/users/me/device-tokens` | required | `{token,platform:'ANDROID'\|'IOS'}` | 204 | |
| DELETE `/users/me/device-tokens` | required | `{token}` (body on DELETE; use POST if your proxy strips it) | 204 | |
| GET `/users/me/export` | required | | `UserExport` | |
| DELETE `/users/me` | required | `{password}` (body on DELETE) | 204. Anonymise user, delete trips, favorites, notifications, device tokens, keep bookings anonymised | 401 |
| GET `/categories` | none | | `CategoryDto[]` | |
| GET `/regions` | none | | `string[]` (published regions) | |
| GET `/destinations` | optional | `q, category(slug), region, minRating, sort(relevance\|name\|rating\|newest\|distance), lat, lng, limit, cursor` | `Page<DestinationSummary>` | 400 unknown sort or distance without lat/lng |
| GET `/destinations/slug/:slug` | optional | | `DestinationDetail` | 404 |
| GET `/destinations/:id` | optional | | `DestinationDetail` | 404 |
| GET `/destinations/:id/attractions` | none | | `AttractionDto[]` | |
| GET `/destinations/:id/nearby` | optional | | `DestinationSummary[]` (5, with `distanceKm`) | |
| GET `/users/me/favorites` | required | `limit,cursor` | `Page<DestinationSummary>` (unpublished hidden, kept) | |
| PUT `/users/me/favorites/:destinationId` | required | | 204, idempotent | 404 unpublished |
| DELETE `/users/me/favorites/:destinationId` | required | | 204 | |
| GET `/destinations/:id/reviews` | optional | `limit,cursor` | `ReviewList` (PUBLISHED + the caller's own PENDING/HIDDEN, `avgRating`, `reviewCount` from PUBLISHED only) | |
| POST `/destinations/:id/reviews` | required, verified | `{rating 1-5, comment?<=1000}` | 201 `ReviewDto` (status PENDING) | 403 `EMAIL_NOT_VERIFIED`, 409 `REVIEW_ALREADY_EXISTS`, 429 (5/h) |
| PATCH `/reviews/:id` | required | `{rating?,comment?}` | `ReviewDto` (published review returns to PENDING) | 404 not owner |
| DELETE `/reviews/:id` | required | | 204 | 404 not owner |
| POST `/reviews/:id/report` | required | `{reason}` | 201 `{reported:true}` | 403 own review |
| GET `/trips` | required | | `Page<TripDto>` (own, by start date) | |
| POST `/trips` | required | `{title,description?,startDate,endDate}` | 201 `TripDetail` | 400 end before start, 422 `TRIP_LIMIT_REACHED` (50) |
| GET `/trips/:id` | required | | `TripDetail` (items by `displayOrder`, `outOfRange` flag) | 404 |
| PATCH `/trips/:id` | required | `{title?,description?,startDate?,endDate?,status?}` | `TripDetail`. Shortening never deletes items | 400, 404 |
| DELETE `/trips/:id` | required | | 204 (bookings keep their own status) | 404 |
| POST `/trips/:id/items` | required | `{destinationId,visitDate?,startTime?,endTime?,notes?}` | 201 `TripItemDto`. Never creates a booking | 404 unpublished, 422 `TRIP_ITEM_OUT_OF_RANGE`, 400 time order, 422 limit (100) |
| PUT `/trips/:id/items/order` | required | `{itemIds[]}` (all items once) | `TripDetail` | 400 |
| PATCH `/trips/:id/items/:itemId` | required | `{visitDate?\|null,startTime?,endTime?,notes?}` | `TripItemDto` | 422 range, 400 times |
| DELETE `/trips/:id/items/:itemId` | required | | 204 (re-numbers `displayOrder`) | 404 |
| GET `/services` | none | `type, region, priceBand(low<=3000<mid<=12000<high), q, limit, cursor` | `Page<ServiceSummary>` | |
| GET `/services/:id` | none | | `ServiceDetail` | 404 |
| POST `/bookings` | required, verified | header `Idempotency-Key`; `{serviceId,startDate,endDate?,guestCount,contactName,contactPhone,userNote?,tripId?}` | 201 `BookingDto` (PENDING, `expiresAt` = +7 days) | 400 missing key, 403 `EMAIL_NOT_VERIFIED`, 404, 409 `BOOKING_DUPLICATE_ACTIVE`, 422 (past date, >18 months, hotel needs end date after start, guests > `maxGuests`), 429 (10/day) |
| GET `/bookings/me` | required | `status?` | `Page<BookingDto>` | |
| GET `/bookings/:id` | required | | `BookingDto` (`adminNote` only when marked visible) | 404 |
| POST `/bookings/:id/cancel` | required | | `BookingDto` (user may cancel only while PENDING) | 409 `BOOKING_INVALID_TRANSITION` |
| GET `/notifications` | required | `unread?,limit,cursor` | `Page<NotificationDto>` | |
| GET `/notifications/unread-count` | required | | `{count}` | |
| POST `/notifications/read-all` | required | | 204 | |
| PATCH `/notifications/:id/read` | required | | `NotificationDto` | 404 |

## Behaviour the backend must reproduce
- **Booking states** (`BOOKING_TRANSITIONS` in `packages/shared`): PENDING to CONFIRMED / REJECTED (admin), CANCELLED (user or admin), EXPIRED (system after 7 days); CONFIRMED to CANCELLED (admin) or COMPLETED (system after the end date). Each change writes history and a notification. A PENDING request is never described as confirmed.
- **Booking snapshot:** service name, provider, type and indicative price are copied at request time.
- **Rating:** `avgRating` and `reviewCount` count PUBLISHED reviews only.
- **Search:** case, diacritics and small typos tolerated ("Lalibella" finds Lalibela); default sort is relevance when `q` is set, otherwise rating.
- **Optional auth:** if a token is sent and it is expired, return 401 `TOKEN_EXPIRED` (do not silently treat as guest).
- **Mock-only routes** (`/__dev/*`) stand in for the admin dashboard and scheduled jobs. They are not part of the real API: the admin web app needs real endpoints for confirm, reject, cancel booking and publish or hide review, plus the expiry and completion jobs.

## Additions compared with SRS v2.0 section 8.3
`GET /regions`, `GET/PUT /users/me/preferences`, `POST /users/me/email`, `GET /notifications/unread-count`, `POST /auth/refresh` returns the user, `DELETE /users/me` requires the password. Add them to the SRS when you accept this contract.

## Admin endpoints still to design
Destinations, categories, attractions, images, providers, services, booking decisions, review moderation, users, audit log and metrics (SRS 5.12). The admin dashboard is a separate app.
