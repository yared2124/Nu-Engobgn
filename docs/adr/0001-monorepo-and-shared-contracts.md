# ADR 0001: npm + Turborepo monorepo with a shared contracts package

**Status:** Accepted

**Context:** One small team owns the mobile app, admin dashboard and API. Enums, limits, validation and error codes must not drift between them.

**Decision:** Use an npm workspace with Turborepo. `packages/shared` (built with tsup to CJS and ESM) holds enums, Zod schemas, limits and error codes. Apps depend on it through local workspace paths.

**Consequences:** One lockfile and one CI pipeline; shared changes rebuild dependents. Workspace setup adds complexity (Metro and Expo need workspace-aware config if shared imports fail to resolve). Revisit if teams split.
