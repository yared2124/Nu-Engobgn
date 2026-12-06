# Nu Engobgn

Ethiopia tourism and travel guide: discover destinations, plan private trips, submit booking requests that administrators review. No online payment.

| Part            | Path              | Stack                                   |
| --------------- | ----------------- | --------------------------------------- |
| Mobile app      | `apps/mobile`     | Expo, React Native, TypeScript          |
| API             | `apps/api`        | NestJS, Prisma, PostgreSQL              |
| Admin dashboard | `apps/admin`      | Next.js, TypeScript                     |
| Contracts       | `packages/shared` | Enums, Zod schemas, limits, error codes |
| Shared config   | `packages/config` | tsconfig and ESLint presets             |

Requirements live in `docs/srs.md` (v2.0). The mobile app is feature-complete on mock data; the backend contract is `docs/api-contract.md`. Database design: `docs/erd.md`. Mobile design system: `docs/design-system.md`.

## Quick start

```bash
nvm use                    # Node 20 (.nvmrc)
npm install
npm run db:up              # Postgres, MailHog, MinIO via Docker
cp apps/api/.env.example apps/api/.env
npm run build --workspace @nu/shared
npm exec prisma migrate dev --workspace @nu/api -- --name init
# then add the raw SQL from apps/api/prisma/sql-notes.md to that first migration
npm run db:seed
npm run dev:api             # http://localhost:3000/api/v1/health  (Swagger: /docs)
npm run dev:mobile          # Expo
```

## Scripts

`npm run build | lint | typecheck | test | format` run across all packages through Turborepo. CI runs the same checks (`.github/workflows/ci.yml`).

## Rules that matter

1. Enums, limits and error codes are defined only in `packages/shared`.
2. Authorization is enforced in the API; hiding a button is not security.
3. Booking transitions are enforced only in the API (`BOOKING_TRANSITIONS` in shared documents them).
4. No hard-coded hex colours in the mobile app (ESLint enforces it); use theme tokens.
5. Never commit secrets. Only `.env.example` files are tracked.
