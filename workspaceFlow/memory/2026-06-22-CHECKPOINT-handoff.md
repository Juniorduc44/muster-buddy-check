# CHECKPOINT / HANDOFF — 2026-06-22 (anon sign-in fix)

_For the next Claude instance continuing in the terminal. Read CLAUDE.md first, then this._

## TL;DR of where we are
Working on `claude` branch. Just fixed the **anonymous public sign-in** bug. Code is
committed and builds clean. **Not yet verified against the live DB and not yet shipped to
`main`.** Your job: verify → ship → release `v4.2.1` → remind user to revoke token.

## The whole feature arc (already shipped to main, live)
1. `v4.1.0` — creator-only receipt verification (QR scan on Results page), public `/verify` retired.
2. `v4.1.1` — mobile QR scanner fix (native BarcodeDetector + reliable camera).
3. `v4.2.0` — public/private submission toggle (`mustersheets.is_public`). DB migration
   `supabase/migrations/20260622_add_is_public_toggle.sql` **already applied to the live
   Supabase project `ypvoijfxlfxiyoekxgzx`** via the Management API.

Rollback baseline tag: `v4.0.4`. Details + revert SQL in
[[2026-06-22-public-private-toggle-and-anon-signin-fix]].

## The bug just fixed (committed on `claude`, NOT on main yet)
Public anonymous sign-in failed with "Public submissions are not allowed" (42501).
**Two distinct RLS causes, both proven against the live DB with the anon key:**
1. `.insert([row]).select()` → the `.select()` read-back is denied (no anon SELECT policy
   on `musterentries`, by design) → 42501, even though the insert itself is allowed.
2. The follow-up `.update({attendance_hash}).eq('id', …)` matched **0 rows** for anon —
   Postgres applies SELECT policies to an UPDATE's WHERE clause, and anon has none. So the
   receipt hash was silently never stored for anonymous attendees.

**Fix (in `src/pages/AttendancePage.tsx`, `handleSubmit`):** generate `id` + `created_at`
client-side, compute the receipt hash FIRST, and write it in a SINGLE `insert` (no
`.select()`, no separate update). Hashing is guarded so a hash failure still records
attendance. This needs only the INSERT policy → works for public(anon) and private(creator).
No DB/RLS change required for this fix; no anon SELECT policy added (privacy preserved).

## Verified facts (live DB, anon key)
- anon INSERT `return=minimal` on a public+active sheet → 201 (works).
- anon INSERT `return=representation` → 401/42501 (the `.select()` problem).
- anon UPDATE by id → 204 but 0 rows / hash stays null (the silent-no-op problem).
- Live `musterentries` policies snapshot + grants: see [[2026-06-22-public-private-toggle-and-anon-signin-fix]].
- Test sheet used for probes: `f19d346c-e1fd-4e93-abd9-00f1042a6a86` (public, active, no expiry).
- All probe rows (ZZTest/ZZProbe/ZZ + the `1111…` row) were deleted. **Verify none remain:**
  `select id,first_name,last_name from public.musterentries where first_name in ('ZZ','ZZTest','ZZProbe') or id='11111111-1111-1111-1111-111111111111';`

## REMAINING WORK (do these in order)
1. **Verify the new flow as anon** against the live DB (single insert WITH hash included):
   should be 201 and the hash should be stored. Then delete the probe row.
2. **Ship to main (selective merge — never `git merge claude`):**
   ```
   git checkout main
   git checkout claude -- src/pages/AttendancePage.tsx
   git commit -m "Fix anonymous public sign-in: store receipt hash in the insert"
   git push origin main
   git checkout claude
   ```
   Confirm no scaffolding staged: `git diff --cached --name-only | grep -E 'workspaceFlow|CLAUDE.md'` (should be empty).
3. **Release:** tag + `gh release create v4.2.1 --latest` (gh is installed + authed as Juniorduc44).
4. **Netlify** auto-deploys from main (GitHub Pages workflows are broken/ignored — Netlify is the live site: mustersheets.netlify.app). Ask user to test public anon sign-in there.
5. **Token cleanup:** user added `SUPABASE_ACCESS_TOKEN` (sbp_) to `.env` (gitignored) for the
   Management API. Remind them to **revoke it** at supabase.com/dashboard/account/tokens and
   remove the line from `.env` once done. (It auto-expires ~1 day.)

## How to run SQL / test as anon (Management API + anon key)
`.env` has `SUPABASE_ACCESS_TOKEN`. Project ref `ypvoijfxlfxiyoekxgzx`. Anon key is hardcoded
in `src/integrations/supabase/client.ts` (publishable — safe). Cloudflare blocks Python urllib
(error 1010) — use `curl` with `-H "User-Agent: Mozilla/5.0"`. Pattern:
```
set -a; . ./.env; set +a
# run arbitrary SQL:
python3 -c "import json,sys;print(json.dumps({'query':sys.argv[1]}))" "SELECT 1;" \
 | curl -s -X POST "https://api.supabase.com/v1/projects/ypvoijfxlfxiyoekxgzx/database/query" \
   -H "Authorization: Bearer $SUPABASE_ACCESS_TOKEN" -H "Content-Type: application/json" \
   -H "User-Agent: Mozilla/5.0" --data @-
```

## Workflow rules (from CLAUDE.md — follow exactly)
- All work on `claude`. App changes reach `main` ONLY via selective `git checkout main && git checkout claude -- <paths>`. `workspaceFlow/` + `CLAUDE.md` NEVER go to main.
- Commit message footer: `Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>`.
- `.env` is gitignored; never commit it or the token.
- Build needs `.env` with `VITE_APP_FAVICON` + `VITE_APP_OG_IMAGE` or `index.html` placeholders break the build (already present locally).
