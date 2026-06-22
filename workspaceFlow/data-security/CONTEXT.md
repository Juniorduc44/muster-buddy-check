# Data & Security Workspace

_Last updated: 2026-06-20_

Supabase data layer, Row Level Security, auth, and the attendance-hash receipt system. This workspace combines data management and security because in this app they are the same surface: RLS *is* the access-control model.

## Data model (Postgres, schema `public`)
- `mustersheets` — a sheet/event. Key columns: `id`, `creator_id` (→ `auth.uid()`), `is_active`, `is_public`, `expires_at`. `is_public` (default `true`) toggles submission mode: `true` = anyone with the link can sign in (anon or authed); `false` = only the creator can add entries (in-person/desk sign-in; the public form is hidden).
- `musterentries` — one attendance sign-in. Key columns: `id`, `sheet_id` (→ `mustersheets.id`), `user_id` (null for anonymous), attendee fields, and `attendance_hash`.

## Files
- `supabase/migrations/*.sql` — **source of truth** for schema + RLS, applied in date order:
  - `20250621_rls_policies.sql` — the 6 RLS policies
  - `20250622_apply_rls_function.sql` — RPC used by the apply script
  - `20250623_add_attendance_hash.sql` — adds `attendance_hash`
  - `20260622_add_is_public_toggle.sql` — adds `is_public`; replaces the single INSERT policy with mode-aware ones (`Public sign-ins on public sheets` for anyone on public sheets; `Owners can add entries to their sheets` for the creator on any sheet) + ensures `Creators can update entries` so owner desk sign-ins can write the hash. **Must be applied to the live DB** (`npm run apply-rls` with the service key, or paste into the Supabase SQL editor).
- Root SQL (`apply_rls_policies.sql`, `create_tables_and_policies.sql`, `fix_anonymous_hash_updates.sql`) — helper/one-shot scripts.
- `scripts/apply-rls-policies.js` — `npm run apply-rls`; connects with `SUPABASE_SERVICE_KEY` and installs policies.
- `supabase/functions/generate-hash/index.ts` — edge function for server-side hashing.
- `src/integrations/supabase/client.ts` — browser client (holds the **anon/publishable** key; safe to be public). `types.ts` is generated DB types.
- `src/lib/hash-utils.ts` — SHA-256 attendance receipt hash (Web Crypto, with a weak fallback). `isValidHashFormat` gates receipt input on the creator's verify panel.

## Receipt verification model (creator-only)
Verification is **creator-only** and never public. It lives on `ResultsPage` (`/results/:sheetId`), which already requires auth, enforces `creator_id === auth.uid()`, and loads all of the sheet's `musterentries` (incl. `attendance_hash`) via RLS Policy 5. A scanned/entered receipt is matched **locally** against that already-loaded `records` array — **no new query, no RLS change, no data exposure**. The old public `/verify` page (anon SELECT by hash, blocked by RLS anyway) was **retired** as a privacy/exploit risk. A match proves the receipt belongs to an attendee of *this* creator's sheet.

## RLS policy intent (`musterentries` / `mustersheets`)
1. Public can SELECT active, non-expired sheets (attendance page). 2. Owners manage their own sheets (`creator_id = auth.uid()`). 3. INSERT entries: **public sheets** → anyone (anon/authed) when active & not expired; **any sheet** → the creator (authed) on their own active sheet (private desk sign-in). 4. Anon UPDATE entries + Creators UPDATE their sheet's entries (to write the hash). 5. Owners SELECT all entries for their sheets. 6. Authed attendees SELECT only their own entry.

## What good looks like
Schema/policy changes land as a **new dated migration** (never edit an applied one), are mirrored in `src/integrations/supabase/types.ts` if columns change, keep public pages working without auth, and apply cleanly via `npm run apply-rls`.

## Known security issues to track (do not silently change app behavior)
- **Policy 4 `Allow anonymous hash updates` uses `USING (true)`** → any anonymous client can UPDATE any entry row. Tighten before relying on hashes as tamper-proof. Logged in `workspaceFlow/memory/`.
- `hash-utils.ts` salt is a hardcoded client-side constant → the SHA-256 receipt is integrity-only, not secret-keyed. Server-side `generate-hash` is the stronger path.

## Avoid
Editing applied migrations · committing the **service_role** key (anon key is fine) · loosening RLS to "fix" a bug without noting the exposure · diverging the SQL helper scripts from the migrations.
