# Architecture — MzansiBuilds

## Use case diagram

```mermaid
flowchart LR
  U[Developer]
  U --> UC1[Sign up / Login]
  U --> UC2[Create profile]
  U --> UC3[Create project]
  U --> UC4[Browse feed]
  U --> UC5[Open project detail]
  U --> UC6[Comment]
  U --> UC7[Raise hand]
  U --> UC8[Add milestone]
  U --> UC9[Update project stage]
  U --> UC10[View celebration wall]
  O[Project owner]
  O --> UC11[Accept or decline collaboration]
```

## System overview

MzansiBuilds is a **mobile-first** client (Expo) talking **directly** to Supabase: Postgres (with RLS), Auth, Realtime, and Storage. There is no custom Node API in this repo; all authorization is enforced in the database via **Row Level Security**.

```mermaid
flowchart LR
  subgraph client [Expo app]
    UI[Expo Router UI]
    RQ[TanStack Query]
    Z[Zustand auth]
    Zod[Zod validation]
  end
  subgraph supa [Supabase]
    Auth[Auth]
    PG[(Postgres + RLS)]
    RT[Realtime]
    ST[Storage avatars]
  end
  UI --> Zod
  UI --> RQ
  RQ --> PG
  RQ --> ST
  Z --> Auth
  UI --> RT
  RT -.invalidate.- RQ
```

## Data flow

1. **Auth** — `supabase.auth` persists session in **AsyncStorage**. `auth-store` bootstraps session and subscribes to auth state changes.
2. **Onboarding gate** — After login, `app/index.tsx` loads `users` row via React Query. If missing → `/(onboarding)/profile`; else → `/(tabs)`.
3. **Reads** — Feature hooks (`useProjectFeed`, `useProjectDetail`, `useComments`, …) call **repository** functions that wrap `supabase.from(...).select(...)`.
4. **Writes** — Mutations validate with **Zod**, then `insert` / `update` / `upsert`. On success, React Query **invalidates** related keys; **Realtime** listeners also invalidate for live updates.
5. **Avatars** — Local image → `fetch(uri).arrayBuffer()` → Storage upload under `{userId}/avatar.jpg` → `users.avatar_path` stores the object key; public URLs via `getPublicUrl` (public bucket).

## Key design decisions

| Decision | Rationale |
|----------|-----------|
| Supabase client in app | Faster iteration for challenge scope; RLS is the security boundary. |
| Zod on the client | Fail fast, consistent UX; does not replace server-side constraints + RLS. |
| Multi-query feed aggregation | One query for projects, one for owners, one for milestones; merge latest milestone per project in TypeScript (simple, avoids brittle PostgREST embeds). |
| Typed routes vs `as Href` | Expo Router generated types may lag new routes; dynamic `/project/[id]` navigation uses a narrow `Href` assertion at the call site. |
| `tsconfig` excludes `tests/` | Keeps `tsc --noEmit` green without pulling Jest globals into app typecheck; Jest runs tests independently. |

## Entity relationship (logical)

```mermaid
erDiagram
  users ||--o{ projects : owns
  users ||--o{ comments : writes
  users ||--o{ collaboration_requests : requests
  projects ||--o{ milestones : has
  projects ||--o{ comments : receives
  projects ||--o{ collaboration_requests : receives
  projects ||--o| celebrations : snapshot
```

## Sequence — Raise hand

```mermaid
sequenceDiagram
  participant Dev as Developer
  participant App as App
  participant DB as Postgres RLS
  participant Owner as Owner
  Dev->>App: Raise hand + optional message
  App->>App: Zod validate
  App->>DB: INSERT collaboration_requests
  DB-->>App: OK / unique violation
  Owner->>App: Open project
  App->>DB: SELECT requests (owner policy)
  Owner->>App: Accept / decline
  App->>DB: UPDATE status + responded_at
```

## Repository layout

- `services/*-repo.ts` — IO + Zod parsing of rows.
- `services/*-input-schema.ts` — Zod-only modules so tests do not load the Supabase client.
- `hooks/use-*.ts` — Query keys, Realtime channels, invalidation.

## CI

GitHub Actions runs `npm ci`, `npm run lint`, `npm run typecheck`, and `npm test` with dummy `EXPO_PUBLIC_*` env vars so `app.config.ts` / tooling does not require secrets on the runner.
