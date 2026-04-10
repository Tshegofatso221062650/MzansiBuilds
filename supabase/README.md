# Supabase

Apply database changes in order:

1. Open the Supabase dashboard → **SQL Editor**.
2. Paste and run `migrations/001_initial_schema.sql`.

If you see errors that a table is **already a member of** `supabase_realtime`, remove or comment out the corresponding `alter publication supabase_realtime add table ...` line and re-run the rest.

After migration: confirm **Authentication** providers are enabled as needed, and **Storage** shows the `avatars` bucket.
