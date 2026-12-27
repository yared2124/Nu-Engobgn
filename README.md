# Nu Engobgn

[![Node.js](https://img.shields.io/badge/Node.js-20.18.0-339933?logo=nodedotjs&logoColor=white)](.nvmrc)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6?logo=typescript&logoColor=white)](tsconfig.base.json)
[![Turborepo](https://img.shields.io/badge/Monorepo-Turborepo-EF4444?logo=turborepo&logoColor=white)](turbo.json)
[![Expo](https://img.shields.io/badge/Mobile-Expo%2058%20%2F%20RN-000020?logo=expo&logoColor=white)](apps/mobile/package.json)
[![Next.js](https://img.shields.io/badge/Admin-Next.js%2016-000000?logo=nextdotjs&logoColor=white)](apps/admin/package.json)
[![NestJS](https://img.shields.io/badge/API-NestJS%20%2B%20Prisma-E0234E?logo=nestjs&logoColor=white)](apps/api/package.json)

**Nu Engobgn** is an Ethiopia tourism and travel guide platform that helps travelers discover destinations, organize private itineraries, and submit booking requests reviewed by administrators—without online payment processing.

Built as an npm + Turborepo TypeScript monorepo, Nu Engobgn keeps its mobile app, web admin dashboard, REST API, and local mock backend synchronized through a single shared contracts package (`@nu/shared`).

---

## Table of Contents

- [Key Features](#key-features)
- [Architecture](#architecture)
- [Repository Structure](#repository-structure)
- [Prerequisites](#prerequisites)
- [Getting Started](#getting-started)
  - [Option A: Fast Full-Stack Dev (Shared Mock Server)](#option-a-fast-full-stack-dev-shared-mock-server)
  - [Option B: NestJS API + Docker Infrastructure](#option-b-nestjs-api--docker-infrastructure)
- [Demo Accounts (Mock Server)](#demo-accounts-mock-server)
- [Environment Configuration](#environment-configuration)
- [Local Infrastructure Services](#local-infrastructure-services)
- [Available Scripts](#available-scripts)
- [Engineering Standards & Rules](#engineering-standards--rules)
- [CI/CD & Quality Gates](#cicd--quality-gates)
- [Documentation](#documentation)
- [Contributing](#contributing)

---

## Key Features

### Traveler Mobile App (`apps/mobile`)

- **Destination Discovery:** Browse and filter Ethiopian destinations by category, region, rating, keyword, and proximity with interactive maps and nearby attractions.
- **Private Trip Planner:** Create multi-day itineraries, schedule ordered destination stops, and manage trip dates without losing out-of-range items.
- **Request-Based Bookings:** Submit hotel, tour guide, and tour package booking requests with idempotency keys and clear **"Pending review"** status semantics (no online payments).
- **Verified Reviews & Favorites:** Save destinations, download offline-friendly guides, and publish ratings/reviews after email verification.
- **Accessible Design System:** WCAG AA-tested color tokens, 48 dp touch targets, 200% font scaling support, and Plus Jakarta Sans + Noto Sans Ethiopic typography.

### Web Admin Dashboard (`apps/admin`)

- **Operations Dashboard:** Real-time KPI cards, booking status distribution, weekly trends, and `> 24h` SLA breach alerts.
- **Destinations & Publish Checklist:** Filterable catalog with image uploads, CSV export, and content quality gates before publishing.
- **Providers & Services Directory:** Manage `HOTEL`, `TOUR_GUIDE`, and `TOUR_PACKAGE` listings with provider verification toggles.
- **Booking Approval Queue:** Oldest-pending-first triage enforcing `@nu/shared` state transitions (`BOOKING_TRANSITIONS`) and structured rejection reasons.
- **Review Moderation & Governance:** Publish/hide/remove flagged reviews with automatic rating recalculation, RBAC user management, TOTP MFA readiness, and an append-only audit log.

### Shared Contracts & Backends (`packages/shared`, `packages/mock-server`, `apps/api`)

- **Unified Contracts (`@nu/shared`):** Single source of truth for domain enums, Zod validation schemas, limits, booking transitions, and structured error codes.
- **Shared Mock API (`@nu/mock-server`):** Persistent local REST API and multipart image upload server so Mobile and Web Admin stay live-synced during local development without needing Docker.
- **Production API Scaffold (`@nu/api`):** NestJS + Prisma + PostgreSQL service configured with Helmet, CORS allowlisting, rate limiting, and OpenAPI/Swagger documentation.

---

## Architecture

```mermaid
flowchart LR
  Mobile["Mobile App\n(Expo / React Native)"]
  Admin["Admin Dashboard\n(Next.js :3001)"]
  Shared["@nu/shared\n(Enums, Zod Schemas, Limits, Errors)"]

  subgraph Backend["API Layer (:3000 /api/v1)"]
    Mock["@nu/mock-server\n(Local Dev Mock + Uploads)"]
    API["@nu/api\n(NestJS + Prisma)"]
  end

  subgraph Infra["Local Infrastructure (Docker)"]
    PG["PostgreSQL 16\n(:5432 / :5433)"]
    MinIO["MinIO S3 Storage\n(:9000 / :9001)"]
    MailHog["MailHog SMTP\n(:1025 / :8025)"]
  end

  Mobile -->|REST / JSON| Backend
  Admin -->|REST / JSON| Backend
  Shared -.-> Mobile
  Shared -.-> Admin
  Shared -.-> Mock
  Shared -.-> API
  API --> PG
  API --> MinIO
  API --> MailHog
```

---

## Repository Structure

| Workspace / Directory  | Package Name        | Stack / Purpose                                                                |
| ---------------------- | ------------------- | ------------------------------------------------------------------------------ |
| `apps/mobile`          | `nu-engobgn-mobile` | Expo 58, React Native, Expo Router, TanStack Query, TypeScript                 |
| `apps/admin`           | `@nu/admin`         | Next.js 16, React 19, Tailwind CSS, Lucide Icons, TypeScript                   |
| `apps/api`             | `@nu/api`           | NestJS 10, Prisma 5, PostgreSQL 16, Swagger/OpenAPI, Helmet                    |
| `packages/mock-server` | `@nu/mock-server`   | Local mock REST API, unified seed dataset, and local image upload server       |
| `packages/shared`      | `@nu/shared`        | Shared enums, `BOOKING_TRANSITIONS`, Zod schemas, limits, error codes (`tsup`) |
| `packages/config`      | `@nu/config`        | Shared ESLint and TypeScript configuration presets                             |
| `infra/`               | —                   | Docker Compose stack for PostgreSQL, MailHog, and MinIO                        |
| `docs/`                | —                   | Setup guide, 52-route API contract, ERD, design system, and ADRs               |

---

## Prerequisites

- **Node.js `20.18.0`** (pinned in [`.nvmrc`](.nvmrc); minimum supported `>=20.11.0`)
- **npm** (comes with Node.js; this repo uses npm workspaces)
- **Docker & Docker Compose** (required when running `@nu/api` and local Postgres/MinIO/MailHog)
- **Expo Go** (physical device) or **Android Emulator / iOS Simulator** for mobile testing

---

## Getting Started

First, align your Node version, install dependencies, and build the shared contracts package:

```bash
nvm use
npm install
npm run build --workspace @nu/shared
```

### Option A: Fast Full-Stack Dev (Shared Mock Server)

Run the **Mobile App** and **Admin Dashboard** together against the shared persistent mock server—no Docker setup required. Changes made in Admin (e.g., approving bookings, uploading destination images, moderating reviews) reflect live in Mobile.

1. **Copy environment templates:**

   ```bash
   cp apps/admin/.env.example apps/admin/.env
   cp apps/mobile/.env.example apps/mobile/.env
   ```

2. **Start the shared mock API server** (listens on `http://localhost:3000/api/v1` and binds `0.0.0.0` for LAN access):

   ```bash
   npm run dev:mock
   ```

3. **In separate terminals, start the Admin Dashboard and Mobile App:**
   ```bash
   npm run dev:admin    # http://localhost:3001
   npm run dev:mobile   # Expo Dev Server (Expo Go auto-resolves localhost to your LAN IP)
   ```

> **Note:** To run the mobile app completely standalone without `@nu/mock-server`, set `EXPO_PUBLIC_USE_MOCK=true` in `apps/mobile/.env`.

### Option B: NestJS API + Docker Infrastructure

Use this setup when developing or testing against the NestJS + PostgreSQL backend.

1. **Start local Docker services** (Postgres, Test Postgres, MailHog, MinIO):

   ```bash
   npm run db:up
   ```

2. **Configure environment files:**

   ```bash
   cp apps/api/.env.example apps/api/.env
   cp apps/admin/.env.example apps/admin/.env
   cp apps/mobile/.env.example apps/mobile/.env
   ```

3. **Generate Prisma client, run migrations, and seed the database:**

   ```bash
   npm exec prisma generate --workspace @nu/api
   npm exec prisma migrate dev --workspace @nu/api -- --name init
   # Append the raw PostgreSQL constraints/indexes from apps/api/prisma/sql-notes.md
   # to the initial migration (pg_trgm, citext, CHECK constraints, FTS/trigram indexes, audit protection)
   npm run db:seed
   ```

4. **Start the NestJS API:**
   ```bash
   npm run dev:api
   ```
   - Health check: `http://localhost:3000/api/v1/health`
   - Swagger UI (non-production): `http://localhost:3000/docs`

---

## Demo Accounts (Mock Server)

When running `@nu/mock-server`, the following seeded accounts are available:

| Role / State        | Email                 | Password       | Notes                                        |
| ------------------- | --------------------- | -------------- | -------------------------------------------- |
| Verified Traveler   | `demo@nuengobgn.test` | `Password123!` | Full access to trips, bookings, and reviews  |
| Unverified Traveler | `new@nuengobgn.test`  | `Password123!` | Verification & password reset code: `123456` |
| Administrator       | `meron@nuengobgn.et`  | `Password123!` | Web Admin Dashboard access                   |

---

## Environment Configuration

Only `.env.example` templates are tracked in Git. Never commit real credentials or API keys.

| App    | Template                                               | Key Variables                                                                                   |
| ------ | ------------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| API    | [`apps/api/.env.example`](apps/api/.env.example)       | `PORT`, `DATABASE_URL`, `JWT_ACCESS_SECRET`, `CORS_ORIGINS`, `MAIL_*`, `STORAGE_*`              |
| Admin  | [`apps/admin/.env.example`](apps/admin/.env.example)   | `NEXT_PUBLIC_API_URL` (defaults to `http://localhost:3000/api/v1`)                              |
| Mobile | [`apps/mobile/.env.example`](apps/mobile/.env.example) | `EXPO_PUBLIC_USE_MOCK`, `EXPO_PUBLIC_API_URL`, `GOOGLE_MAPS_ANDROID_KEY`, `GOOGLE_MAPS_IOS_KEY` |

---

## Local Infrastructure Services

Defined in [`infra/docker-compose.yml`](infra/docker-compose.yml) (local development only):

| Service           | Container Image          | Ports          | Access / Purpose                                               |
| ----------------- | ------------------------ | -------------- | -------------------------------------------------------------- |
| PostgreSQL (Dev)  | `postgres:16-alpine`     | `5432`         | Primary development database (`nu_engobgn`)                    |
| PostgreSQL (Test) | `postgres:16-alpine`     | `5433`         | Ephemeral `tmpfs` test database (`nu_engobgn_test`)            |
| MailHog           | `mailhog/mailhog:v1.0.1` | `1025`, `8025` | SMTP capture (`1025`) & Web Inbox (`http://localhost:8025`)    |
| MinIO             | `minio/minio:latest`     | `9000`, `9001` | S3-compatible API (`9000`) & Console (`http://localhost:9001`) |

---

## Available Scripts

All monorepo quality tasks are orchestrated via Turborepo and automatically respect workspace dependency ordering (`^build`).

| Command                             | Description                                            |
| ----------------------------------- | ------------------------------------------------------ |
| `npm run dev:mock`                  | Build and start the shared local mock server (`:3000`) |
| `npm run dev:api`                   | Start NestJS API in watch mode (`:3000`)               |
| `npm run dev:admin`                 | Start Next.js Admin Dashboard (`:3001`)                |
| `npm run dev:mobile`                | Start Expo development server for mobile               |
| `npm run build`                     | Build all workspaces via Turborepo                     |
| `npm run lint`                      | Run ESLint across all workspaces                       |
| `npm run typecheck`                 | Run TypeScript type checking across all workspaces     |
| `npm run test`                      | Run Jest / Vitest test suites across all workspaces    |
| `npm run format`                    | Format all supported files with Prettier               |
| `npm run format:check`              | Verify formatting without modifying files              |
| `npm run db:up` / `npm run db:down` | Start or stop local Docker Compose services            |
| `npm run db:migrate`                | Run Prisma migrations for `@nu/api`                    |
| `npm run db:seed`                   | Seed the PostgreSQL database for `@nu/api`             |

---

## Engineering Standards & Rules

These project invariants are enforced through architecture, ESLint rules, and code review:

1. **Single Source of Truth:** Domain enums, limits, Zod schemas, and error codes are defined exclusively in `packages/shared`.
2. **Server-Enforced Security:** Authorization, ownership checks (`404` for other users' private resources, never `403`), and input validation are enforced in the API—never solely by hiding UI controls.
3. **Strict Booking Lifecycle:** Booking state transitions are enforced on the server following `BOOKING_TRANSITIONS` in `@nu/shared`. A `PENDING` booking must never be presented as confirmed.
4. **Tokenized Design Systems:** Hard-coded hex color literals are blocked by ESLint outside theme token files in both `apps/mobile` and `apps/admin`.
5. **Zero Committed Secrets:** Only `.env.example` templates are tracked; pre-commit formatting runs via Husky + `lint-staged`, and CI runs Gitleaks secret scanning.

---

## CI/CD & Quality Gates

GitHub Actions ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) runs two jobs on every pull request and push to `main`:

- **`verify`**: Boots a `postgres:16-alpine` service and runs `npm ci`, `format:check`, `prisma generate`, `prisma migrate deploy`, `lint`, `typecheck`, and `test`.
- **`security`**: Runs `npm audit --omit=dev --audit-level=high` and Gitleaks (`gitleaks/gitleaks-action@v2`) across full Git history.

---

## Documentation

- [Local Setup Guide](docs/setup.md) — Fresh-clone setup checklist
- [API Contract](docs/api-contract.md) — 52 REST routes, conventions, auth, pagination, and error envelope
- [Database ERD](docs/erd.md) — Mermaid entity-relationship diagram mirroring `apps/api/prisma/schema.prisma`
- [PostgreSQL Raw SQL Notes](apps/api/prisma/sql-notes.md) — Extensions, `CHECK` constraints, FTS/trigram indexes, and audit-table protections
- [Mobile Design System](docs/design-system.md) — Color tokens, WCAG contrast guarantees, typography, and component rules
- [ADR 0001: Monorepo & Shared Contracts](docs/adr/0001-monorepo-and-shared-contracts.md) — Rationale for npm workspaces + Turborepo + `@nu/shared`
- [Mobile App Guide](apps/mobile/README.md) — Mobile architecture, mock vs. real switching, and tests
- [Admin Dashboard Guide](apps/admin/README.md) — Admin screens, rules, and workspace commands

---

## Contributing

1. Create a feature branch from `main`.
2. Keep changes scoped and ensure shared contract changes update `@nu/shared` first.
3. Run the full verification suite locally before opening a PR:
   ```bash
   npm run format:check && npm run lint && npm run typecheck && npm run test
   ```
4. Complete the [pull request template](.github/pull_request_template.md), including relevant requirement IDs, API authorization checks, and UI state coverage (loading, empty, error, offline).
