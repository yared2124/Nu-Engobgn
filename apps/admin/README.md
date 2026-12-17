# @nu/admin

Next.js + TypeScript administration dashboard implementing the Nu Engobgn Web Admin Dashboard Design Sheet.

## Screens

- **Dashboard & KPIs** (`/`) — 6 operational KPI cards, booking status donut, weekly trend chart, and `> 24h` SLA breach action list.
- **Destinations & Checklist** (`/destinations`) — filterable destination table, CSV export, and right-side Publish Checklist enforcing content quality gates.
- **Providers & Services** (`/providers`) — tabbed provider/service directory (`HOTEL`, `TOUR_GUIDE`, `TOUR_PACKAGE`) with verification toggle and service details drawer.
- **Booking Queue & Actions** (`/bookings`) — oldest-pending-first booking queue enforcing `BOOKING_TRANSITIONS` and `rejectBookingSchema` from `@nu/shared`.
- **Review Moderation** (`/reviews`) — moderation queue (`PENDING`, `PUBLISHED`, `HIDDEN`, `REMOVED`, `FLAGGED`) that recalculates destination ratings on publish/hide.
- **Users & Roles** (`/users`) — RBAC management, account suspension, staff invite, and TOTP MFA status.
- **System Audit Log** (`/audit-log`) — append-only audit trail recording every admin mutation with JSON payload inspection and CSV export.
- **Settings & Security** (`/settings`) — TOTP MFA lock preview (R-6), `@nu/shared` limits, and mock workspace reset.

## Rules

- Uses Admin Navy `#1A365D` and the mobile green/orange/amber palette (`src/theme/colors.ts`); ESLint blocks hard-coded hex values outside `src/theme/`.
- Admin MFA (TOTP) is required for launch (R-6).
- Never expose `/admin/*` API endpoints to the mobile build.

## Commands

```bash
npm --prefix packages/shared install && npm --prefix packages/shared run build
npm --prefix apps/admin install
npm --prefix apps/admin run dev       # http://localhost:3001
npm --prefix apps/admin run typecheck
npm --prefix apps/admin run lint
npm --prefix apps/admin test
npm --prefix apps/admin run build
```
