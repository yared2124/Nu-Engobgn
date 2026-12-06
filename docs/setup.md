# Setup

1. Install Node 20 and Docker.
2. `npm install`.
3. `npm run db:up` starts Postgres (5432), a test Postgres (5433), MailHog (8025) and MinIO (9001).
4. Copy each `.env.example` to `.env`; local credentials are placeholders for local use only.
5. Build shared contracts: `npm run build --workspace @nu/shared`.
6. Create the first migration, then append the SQL in `apps/api/prisma/sql-notes.md` (CHECK constraints, deferrable order constraint, search indexes, partial unique index, audit-table protection).
7. Seed categories: `npm run db:seed`.

Fresh-clone target: running API, mobile and tests in under 30 minutes (REPO-11).
