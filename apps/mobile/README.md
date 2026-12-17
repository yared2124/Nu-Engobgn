# @nu/mobile

Expo + React Native app. Every feature in the SRS that belongs to the traveler works today against **mock data**; switching to the real API is a configuration change.

## Run

```bash
npm install
cp .env.example .env     # EXPO_PUBLIC_USE_MOCK=true by default
npx expo start           # or: npm start
```

Demo accounts (mock only): `demo@nuengobgn.test` (verified) and `new@nuengobgn.test` (not verified), password `Password123!`. Verification and reset code: `123456`.
Profile > Developer tools (mock only) lets you play the admin: confirm or decline a booking, expire it, publish a review, simulate offline, reset data.

## Where things live

| Path                            | What                                                                                                                                                           |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `app/`                          | Screens (Expo Router). No business logic or fetch calls.                                                                                                       |
| `src/data/`                     | **Mock data and mock server.** `seed/` holds destinations, providers, services, demo users and demo trips and bookings. `mockServer/` answers the REST routes. |
| `src/api/`                      | The only code that talks to a server: `endpoints.ts` (one function per route), `client.ts` (auth, refresh, errors), `transport.ts` (mock or HTTP).             |
| `src/types/api.ts`              | Response shapes (DTOs).                                                                                                                                        |
| `src/features/`                 | React Query hooks per feature, offline guides, forms.                                                                                                          |
| `src/state/`                    | Auth, network, settings, query cache.                                                                                                                          |
| `src/components/`, `src/theme/` | Design system (the design system notes).                                                                                                                       |

## Switching from mock to the real API

1. Build the backend from `api-contract.md` (keep it next to this project, for example in `docs/`).
2. In `.env`: `EXPO_PUBLIC_USE_MOCK=false` and `EXPO_PUBLIC_API_URL=https://your-host/api/v1`.
3. Restart with `expo start -c`. No screen changes: `src/api/transport.ts` swaps the mock for `fetch`.
4. Run `mockServer.spec.ts` ideas against the real API (same status codes and error codes).
5. Remove `src/data/` and `app/settings/dev.tsx` when you no longer need the mock (the `dev` group in `endpoints.ts` goes with them).

Things to confirm when you connect the backend: field names and enums match `types/api.ts`; `401 TOKEN_EXPIRED` for expired tokens; `Idempotency-Key` accepted; 404 (not 403) for other users' resources; DELETE requests with a JSON body are not stripped by your proxy (`DELETE /users/me`, `/users/me/device-tokens`).

## Mock vs real, what changes behaviour

Mock mode adds 350 ms latency, stores its database in AsyncStorage, uses a fixed 6-digit code instead of email, and runs expiry and completion jobs on every request. Real mode uses a 10 s timeout and treats any network failure as offline.

## Placeholders to replace before launch

Sample destinations and services (`src/data/seed`, picsum.photos images), the Privacy and Terms text (`app/settings/privacy.tsx`), Google Maps keys, and the Expo push `projectId`.

## Dependency notes

- `package.json > overrides` pins four `@react-navigation/*` packages. Newer React Navigation releases dropped `query-string`, which Expo Router 4.0.x still imports, so Metro fails without the pin. Remove the overrides after upgrading Expo (`npx expo install --fix`).
- `react-test-renderer` is pinned to 18.3.1 to match React; npm rejects the React 19 renderer.
- `src/shared/index.ts` holds the shared enums, limits, error codes and validation schemas. `@nu/shared` is mapped to it in `tsconfig.json` and the Jest config, so imports did not change. Keep it identical to the backend's copy.

## Tests

`npm test` runs the mock-server contract tests, colour contrast tests and component tests. Type check: `npm run typecheck`. Lint: `npm run lint`.
