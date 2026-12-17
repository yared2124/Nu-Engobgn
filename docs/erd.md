# Database ERD

Source of truth: `apps/api/prisma/schema.prisma`. Matches SRS v2.0 section 7. Renders in GitHub, GitLab and any Mermaid viewer.

```mermaid
erDiagram
  User ||--o| UserProfile : has
  User ||--o{ Session : "refresh sessions"
  User ||--o{ AuthToken : "verify / reset"
  User ||--o{ Favorite : saves
  User ||--o{ Review : writes
  User ||--o{ ReviewReport : reports
  User ||--o{ Trip : owns
  User ||--o{ Booking : requests
  User ||--o{ Notification : receives
  User ||--o{ DeviceToken : registers
  User ||--o{ AuditLog : "acts in"

  Destination ||--o{ DestinationCategory : ""
  Category ||--o{ DestinationCategory : ""
  Destination ||--o{ DestinationImage : has
  Destination ||--o{ Attraction : contains
  Destination ||--o{ Favorite : "saved as"
  Destination ||--o{ Review : "reviewed in"
  Destination ||--o{ TripItem : "scheduled in"

  Review ||--o{ ReviewReport : "reported by"

  Trip ||--o{ TripItem : contains
  Trip |o--o{ Booking : "optional link"

  Provider ||--o{ Service : offers
  Service ||--o| HotelDetail : "if HOTEL"
  Service ||--o| GuideDetail : "if TOUR_GUIDE"
  Service ||--o| PackageDetail : "if TOUR_PACKAGE"
  Service ||--o{ ServiceImage : has
  Service ||--o{ Booking : "requested as"
  Booking ||--o{ BookingStatusHistory : "status changes"

  User {
    uuid id PK
    citext email UK
    string passwordHash
    Role role
    UserStatus status
    datetime emailVerifiedAt
  }
  UserProfile {
    uuid userId PK,FK
    string name
    string phoneE164
    string imageKey
  }
  Session {
    uuid id PK
    uuid userId FK
    uuid familyId
    string refreshTokenHash UK
    datetime expiresAt
    datetime revokedAt
  }
  AuthToken {
    uuid id PK
    uuid userId FK
    enum purpose
    string tokenHash UK
    datetime expiresAt
    datetime usedAt
  }
  Destination {
    uuid id PK
    string slug UK
    string name
    string region
    decimal latitude
    decimal longitude
    ContentStatus status
    datetime lastVerifiedAt
    decimal avgRating
    int reviewCount
  }
  Category {
    uuid id PK
    string name UK
    string slug UK
  }
  DestinationCategory {
    uuid destinationId PK,FK
    uuid categoryId PK,FK
  }
  DestinationImage {
    uuid id PK
    uuid destinationId FK
    string storageKey
    int displayOrder
    boolean isCover
  }
  Attraction {
    uuid id PK
    uuid destinationId FK
    string name
    int displayOrder
  }
  Favorite {
    uuid userId PK,FK
    uuid destinationId PK,FK
    datetime createdAt
  }
  Review {
    uuid id PK
    uuid userId FK
    uuid destinationId FK
    int rating "CHECK 1-5"
    ReviewStatus status
    string comment
  }
  ReviewReport {
    uuid id PK
    uuid reviewId FK
    uuid reporterId FK
    ReportStatus status
  }
  Trip {
    uuid id PK
    uuid userId FK
    string title
    date startDate
    date endDate "CHECK end >= start"
    TripStatus status
  }
  TripItem {
    uuid id PK
    uuid tripId FK
    uuid destinationId FK
    date visitDate
    int displayOrder "UNIQUE per trip"
  }
  Provider {
    uuid id PK
    string name
    string region
    boolean isVerified
    ContentStatus status
  }
  Service {
    uuid id PK
    uuid providerId FK
    ServiceType type
    string name
    decimal priceFromEtb
    int maxGuests
    ContentStatus status
  }
  HotelDetail {
    uuid serviceId PK,FK
    int starRating
  }
  GuideDetail {
    uuid serviceId PK,FK
    string licenseNo
  }
  PackageDetail {
    uuid serviceId PK,FK
    int durationDays
    json itinerary
  }
  ServiceImage {
    uuid id PK
    uuid serviceId FK
    string storageKey
  }
  Booking {
    uuid id PK
    uuid userId FK
    uuid serviceId FK
    uuid tripId FK
    json serviceSnapshot
    date startDate
    date endDate
    int guestCount "CHECK >= 1"
    BookingStatus status
    datetime expiresAt
    string idempotencyKey "UNIQUE per user"
    int version "optimistic lock"
  }
  BookingStatusHistory {
    uuid id PK
    uuid bookingId FK
    BookingStatus fromStatus
    BookingStatus toStatus
    uuid actorId
    string reason
  }
  Notification {
    uuid id PK
    uuid userId FK
    NotificationType type
    datetime readAt
  }
  DeviceToken {
    uuid id PK
    uuid userId FK
    string token UK
    DevicePlatform platform
  }
  AuditLog {
    uuid id PK
    uuid actorId FK
    string action
    string entityType
    string entityId
    json summary
  }
```

## Design notes

| Topic              | Decision                                                                                                                                                                                                      |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Services           | One `Service` table with `type` plus 1:1 detail tables, so `Booking` has a single foreign key (no polymorphic reference).                                                                                     |
| Ownership          | `Trip.userId`, `Booking.userId`, `Favorite.userId`, `Notification.userId` come from the verified token; every query filters by it (IDOR tests).                                                               |
| History safety     | `Booking`, `BookingStatusHistory` and `Service` use `RESTRICT`; deleted accounts are **anonymized** (status DELETED, profile cleared) rather than row-deleted, so booking and audit history survive (PRV-05). |
| Booking integrity  | `serviceSnapshot`, `version` (optimistic locking), `UNIQUE(userId, idempotencyKey)` and a partial unique index allowing one PENDING request per user/service/start date.                                      |
| Reviews            | `UNIQUE(userId, destinationId)`; `avgRating` and `reviewCount` on `Destination` are recomputed in the same transaction as moderation.                                                                         |
| Trips              | `UNIQUE(tripId, displayOrder)` made deferrable so items can be reordered in one transaction; `Trip` and `TripItem` never reference `Booking` status.                                                          |
| Dates              | Trip and booking dates are `date` (no time zone); timestamps are UTC (GR-6).                                                                                                                                  |
| Constraints in SQL | CHECK constraints, GIN full-text and trigram indexes, the partial unique index and the append-only audit rule are in `apps/api/prisma/sql-notes.md` because Prisma cannot express them.                       |
| Cardinality        | A user has many trips; a trip has many items; each item references exactly one published destination (validated by the API).                                                                                  |
