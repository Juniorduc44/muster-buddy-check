# Public/private toggle + anonymous sign-in root cause

_Logged: 2026-06-22 · Workspaces: data-security + frontend_

## What shipped
- `is_public` toggle on `mustersheets` (migration `20260622_add_is_public_toggle.sql`), applied to live project `ypvoijfxlfxiyoekxgzx` via the Management API. Released as v4.2.0.

## Root cause of "Public submissions are not allowed" (anon sign-in)
Reproduced against the live DB with the anon key:
- INSERT with `Prefer: return=minimal` → **201 (succeeds)**. Anon CAN insert on a public+active sheet.
- INSERT with `Prefer: return=representation` (what supabase-js `.insert().select()` sends) → **401, code 42501** "new row violates row-level security policy".

So the blocker is the **read-back**, not the insert: `AttendancePage` did `.insert([recordData]).select()`, and there is **no anon SELECT policy** on `musterentries` (by design — anon must not read others' entries). The `.select()` RETURNING is filtered by RLS and PostgREST surfaces it as 42501.

**Fix (frontend, also more private):** generate the entry `id` + `created_at` client-side and insert WITHOUT `.select()`. We then already know everything needed to compute + store the hash. No anon SELECT policy is added, so no attendee-data exposure. Released as v4.2.1.

## Live `musterentries` policy snapshot (good state, post-toggle)
- INSERT: `Public sign-ins on public sheets` (anon,authenticated; is_public+active), `Owners can add entries to their sheets` (authenticated; creator+active).
- UPDATE: `Allow anonymous hash updates` (anon; USING true), `Creators can update entries` (authenticated; creator).
- SELECT: `Owners can view entries` (authenticated; creator), `Attendees see only their entry` (authenticated; auth.uid()=user_id). **No anon SELECT — intentional.**
- DELETE: `Creators can delete entries`.
- Table GRANTs: anon + authenticated have full DML grants; access is controlled by RLS, not grants.

## Reversion safety net
- **Code baseline:** tag `v4.0.4` (pre-verification, pre-toggle).
- **DB revert to pre-toggle INSERT policy** (only if ever needed):
  ```sql
  DROP POLICY IF EXISTS "Public sign-ins on public sheets" ON public.musterentries;
  DROP POLICY IF EXISTS "Owners can add entries to their sheets" ON public.musterentries;
  -- restore original (note: original was TO anon only)
  CREATE POLICY "Allow QR code sign-ins"
    ON public.musterentries FOR INSERT TO anon
    WITH CHECK (EXISTS (SELECT 1 FROM public.mustersheets WHERE id = sheet_id));
  -- is_public column is harmless to leave; to fully remove:
  -- ALTER TABLE public.mustersheets DROP COLUMN IF EXISTS is_public;
  ```
  NOTE: reverting to the original `TO anon` insert policy reintroduces the
  authenticated-user-can't-sign-in gap, and does NOT fix the `.select()`
  read-back issue. The real fix is the frontend change above.

See also [[2026-06-20-rls-anon-update-exposure]].
