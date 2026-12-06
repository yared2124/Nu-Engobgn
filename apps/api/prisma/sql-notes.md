# Raw SQL that Prisma cannot express (add to the first migration)

```sql
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS citext;

ALTER TABLE "Review"  ADD CONSTRAINT review_rating_range  CHECK ("rating" BETWEEN 1 AND 5);
ALTER TABLE "Trip"    ADD CONSTRAINT trip_dates_valid     CHECK ("endDate" >= "startDate");
ALTER TABLE "Booking" ADD CONSTRAINT booking_guests_pos   CHECK ("guestCount" >= 1);
ALTER TABLE "Booking" ADD CONSTRAINT booking_dates_valid  CHECK ("endDate" IS NULL OR "endDate" >= "startDate");
ALTER TABLE "Destination" ADD CONSTRAINT dest_lat CHECK ("latitude"  IS NULL OR "latitude"  BETWEEN -90  AND 90);
ALTER TABLE "Destination" ADD CONSTRAINT dest_lng CHECK ("longitude" IS NULL OR "longitude" BETWEEN -180 AND 180);

-- Reordering trip items swaps displayOrder values inside one transaction
ALTER TABLE "TripItem" DROP CONSTRAINT IF EXISTS trip_item_order_unique;
ALTER TABLE "TripItem" ADD CONSTRAINT trip_item_order_unique UNIQUE ("tripId", "displayOrder") DEFERRABLE INITIALLY DEFERRED;

-- Search (FR-SRCH-01)
CREATE INDEX destination_search_fts  ON "Destination" USING GIN (to_tsvector('simple', name || ' ' || summary || ' ' || description));
CREATE INDEX destination_name_trgm   ON "Destination" USING GIN (name gin_trgm_ops);

-- One active PENDING request per user/service/start date (FR-BKG-04)
CREATE UNIQUE INDEX booking_one_pending ON "Booking" ("userId","serviceId","startDate") WHERE status = 'PENDING';

-- Audit log is append-only
REVOKE UPDATE, DELETE ON "AuditLog" FROM PUBLIC;
```
