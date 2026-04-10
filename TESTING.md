# Testing — MzansiBuilds

## Goals

- Catch regressions in **pure logic** and **input contracts** quickly on every PR.
- Keep tests **fast** and **independent** of a live Supabase project where possible.

## Stack

| Tool | Role |
|------|------|
| **Jest** | Test runner |
| **jest-expo** | Preset for React Native / Expo |
| **@testing-library/react-native** | Component tests (light usage today) |

## What is tested today

- **Profile gate** — `features/onboarding/profile-gate.ts` redirect rules.
- **Avatar path helper** — `services/storage/avatar-path.ts` (no Supabase import).
- **Zod schemas** — project create, comments, milestones, raise-hand payloads (`*-input-schema.ts` files).
- **Smoke component test** — `tests/auth-flow.test.tsx` (placeholder harness).

Schemas that would pull in `supabase-client` (and thus `expo-constants` / env) are kept in **separate files** from repositories so unit tests do not need `.env`.

## Typecheck vs Jest

- **`npm run typecheck`** runs `tsc --noEmit` over the **app** sources only (`tests/` is excluded in `tsconfig.json`).
- **`npm test`** still compiles and runs everything under `tests/` via Jest’s transformer.

This avoids pulling `@types/jest` into the app program while keeping a single test folder.

## Mocking Supabase (guidance)

For future integration-style tests:

1. **Jest manual mock** — `jest.mock('@/services/supabase/supabase-client', () => ({ supabase: mockClient }))`.
2. **Contract tests** — Mock `from().select().eq()` chains to return fixtures matching Zod-parsed row shapes.
3. **E2E** — Optional Detox / Maestro against a **throwaway** Supabase project (out of scope for current CI).

## Running locally

```bash
npm test
npm run test:watch
```

## CI

GitHub Actions sets dummy `EXPO_PUBLIC_SUPABASE_*` values so Jest and any config that reads env does not fail on the runner.

## Gaps / next steps

- Add **screen-level** tests for auth and onboarding with mocked Supabase auth.
- Add **repository tests** with a mocked client for `fetchProjectFeed` merge logic.
- Consider **Visual regression** only if design stabilizes.
