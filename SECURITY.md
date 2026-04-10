# Security — MzansiBuilds

## Threat model (summary)

| Threat | Description |
|--------|-------------|
| **Broken access control** | User reads or writes another user’s data (profiles, projects, comments, requests). |
| **Auth token theft** | Leaked refresh/access tokens used from another device. |
| **Injection / bad input** | Oversized or malicious strings crashing UI or bloating DB. |
| **Abuse / spam** | Automated comments, collaboration requests, or project creation. |
| **Storage abuse** | Upload of huge or non-image objects to `avatars`. |
| **Realtime leaks** | Channels exposing data the user should not see (mitigated by RLS on underlying tables). |

## Mitigations implemented

### Row Level Security (primary)

All application tables use **RLS** with policies aligned to the app (see `supabase/migrations/001_initial_schema.sql`):

- Users can read profiles; insert/update **only** their own `users` row (`id = auth.uid()`).
- Projects are readable by authenticated users; insert/update/delete only when `owner_id = auth.uid()`.
- Milestones: read for authenticated users; insert/delete only when the user owns the parent project.
- Comments: read for authenticated users; insert as self; delete own.
- Collaboration requests: readable by requester or project owner; insert as self; updates by owner or requester per policy.

**Assumption:** the anon key is public (normal for Supabase client apps); **RLS must stay enabled** on every table exposed to the client.

### Client-side validation (Zod)

Forms and mutations validate shape and length (e.g. comment body, milestone fields, project create). This improves UX and reduces garbage traffic; **it is not a substitute for RLS** or DB constraints.

### Secrets and configuration

- Only **`EXPO_PUBLIC_SUPABASE_URL`** and **`EXPO_PUBLIC_SUPABASE_ANON_KEY`** are embedded in the client bundle.
- **Service role key** must never ship in the app; use it only in trusted server/Edge environments if you add them later.

### Storage (`avatars`)

- Bucket is **public read** so avatars can load without signed URLs.
- Write policies restrict object names to `auth.uid() + '/%'` so users cannot overwrite another user’s folder.

### Transport

- Supabase client uses HTTPS; enforce HTTPS-only project URL.

## Rate limiting (implementation)

The mobile app does not implement server-side rate limits. Recommended production approach:

### 1. Supabase Edge Functions (recommended)

Create an Edge Function for sensitive operations with rate limiting:

```typescript
// Example: Edge Function with rate limiting
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const ratelimit = new Map<string, { count: number; reset: number }>()

serve(async (req) => {
  const userId = req.headers.get('user-id')
  const now = Date.now()
  const window = 60 * 1000 // 1 minute
  const limit = 30 // 30 requests per minute

  const user = ratelimit.get(userId) || { count: 0, reset: now + window }
  
  if (now > user.reset) {
    user.count = 0
    user.reset = now + window
  }

  if (user.count >= limit) {
    return new Response('Too many requests', { status: 429 })
  }

  user.count++
  ratelimit.set(userId, user)

  // Proceed with the actual operation
  // ...
})
```

### 2. Database-level constraints

- Unique `(project_id, requester_id)` on collaboration requests already limits duplicate raises per project.
- Consider adding `created_at` triggers to prevent rapid successive creations:
  ```sql
  CREATE OR REPLACE FUNCTION prevent_rapid_creates()
  RETURNS TRIGGER AS $$
  BEGIN
    IF EXISTS (
      SELECT 1 FROM comments 
      WHERE author_id = NEW.author_id 
      AND created_at > NOW() - INTERVAL '10 seconds'
    ) THEN
      RAISE EXCEPTION 'Please wait before posting another comment';
    END IF;
    RETURN NEW;
  END;
  $$ LANGUAGE plpgsql;

  CREATE TRIGGER rapid_comment_check
  BEFORE INSERT ON comments
  FOR EACH ROW EXECUTE FUNCTION prevent_rapid_creates();
  ```

### 3. Client-side debouncing

Implement debouncing for user actions to prevent accidental double-submissions:
- Disable buttons during mutation
- Add cooldown periods after successful actions
- Show loading states

### 4. Supabase Rate Limiting (PostgreSQL)

Use `pg_net` extension or Supabase's built-in rate limiting features if available in your plan.

### 5. Monitoring and alerts

Set up alerts for:
- Sudden spikes in API calls from a single user/IP
- Unusual patterns (e.g., 100+ comments in 1 hour)
- Failed authentication attempts

Document operational limits in Supabase project settings:
- Max request body size
- Storage max file size
- Concurrent connection limits

## Dependency and CI hygiene

- CI runs **lint**, **typecheck**, and **tests** on every push/PR.
- Run `npm audit` periodically; Expo/React Native ecosystem may flag low-severity advisories — triage before `--force` upgrades.

## Reporting

For a challenge submission, list any known limitations (e.g. no Edge rate limiting yet) and the path to harden (Edge Function + service role only on server).
