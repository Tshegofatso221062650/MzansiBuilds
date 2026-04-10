# MzansiBuilds
<<<<<<< HEAD

Build in public, share progress, collaborate, and celebrate shipped work. Mobile app for the **Derivco Code Skills Challenge**, built with **Expo (React Native)**, **TypeScript**, **Supabase**, **TanStack Query**, and **Zustand**.

## Features

- **Authentication** — Supabase Auth (email/password); session persisted with AsyncStorage.
- **Profile onboarding** — Username, bio, tech stack, optional avatar upload to Storage (`avatars` bucket).
- **Projects** — Create projects (title, description, tech stack, stage, optional support needed).
- **Live feed** — All projects with owner snippet and latest milestone; pull-to-refresh and Realtime invalidation.
- **Project detail** — Full description, stage updates (owner), milestones (owner adds), comments, **Raise hand** (collaboration requests), owner can accept/decline.
- **Celebration wall** — Completed projects with completion date and owner.

## Tech stack

| Layer        | Choice |
|-------------|--------|
| App         | Expo SDK 55, Expo Router, TypeScript (strict) |
| State       | Zustand (auth session), TanStack Query (server state) |
| Backend     | Supabase (Postgres, Auth, Realtime, Storage) |
| Validation  | Zod |
| Tests       | Jest, jest-expo, React Native Testing Library |
| CI          | GitHub Actions (lint, typecheck, test) |

## Prerequisites

- Node.js 20+
- npm
- Supabase project (URL + anon key)
- Expo Go or a dev build for device testing

## Setup

1. **Clone and install** (from this folder, which is the app root):

   ```bash
   npm ci
   ```

2. **Environment** — copy `.env.example` to `.env` and set:

   - `EXPO_PUBLIC_SUPABASE_URL`
   - `EXPO_PUBLIC_SUPABASE_ANON_KEY`

   These are read at build time via `app.config.ts` (never commit `.env`; it is gitignored).

3. **Database** — in the Supabase SQL Editor, run:

   `supabase/migrations/001_initial_schema.sql`

   If a table is already in `supabase_realtime`, skip or comment out the duplicate `alter publication` line for that table.

4. **Start the app**

   ```bash
   npm start
   ```

   Then press `a` / `i` / `w` for Android, iOS simulator, or web.

## Scripts

| Command           | Description        |
|-------------------|--------------------|
| `npm start`       | Expo dev server    |
| `npm run lint`    | ESLint (Expo config) |
| `npm run typecheck` | `tsc --noEmit`   |
| `npm test`        | Jest               |

## Project structure (high level)

- `app/` — Expo Router screens (auth, onboarding, tabs, project stack).
- `components/` — Reusable UI (e.g. feed cards).
- `features/` — Pure logic (e.g. profile gate).
- `hooks/` — React Query hooks + Realtime wiring.
- `services/` — Supabase client, repos, config.
- `store/` — Zustand (auth bootstrap).
- `types/`, `utils/` — Shared types and helpers.
- `tests/` — Unit tests (schemas, gates); app `tsconfig` excludes this folder from `tsc` (Jest still runs tests).
- `supabase/migrations/` — SQL for schema, RLS, Storage policies, Realtime.

## Documentation

- [ARCHITECTURE.md](./ARCHITECTURE.md) — System design, data flow, diagrams.
- [SECURITY.md](./SECURITY.md) — Threat model and mitigations.
- [TESTING.md](./TESTING.md) — Testing strategy.

## Optional: EAS / production builds

Configure [EAS Build](https://docs.expo.dev/build/introduction/) and add a workflow step for `eas build` when you are ready; the included CI focuses on fast feedback (lint, types, tests).

## License

Private / challenge submission — adjust as needed for your team.
=======
MzansiBuilds is a platform that helps developers to build publicly and keep up with what other developers are building.
>>>>>>> e5b81ccd1e01b9d17037f6dbc698891db1e1ab41
