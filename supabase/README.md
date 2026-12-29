# Supabase (not wired up)

The original project notes mentioned Supabase for auth, storage, and history. This repository does not include a live Supabase project, and the current app keeps estimates in browser `localStorage`.

`schema.sql` is a proposed local-development schema only. Do not apply it to a production database from this health-pass change.

If you later add Supabase:

1. Copy `frontend/.env.example` to `frontend/.env.local`.
2. Use the project URL and anon key from your own Supabase dashboard.
3. Keep the service-role key off the client.
