# ID Plugin Progress Log

Append-only record of work completed on the ID plugin (enrollment & verification). Each entry carries a timestamp and the commit hash that shipped it to `main`. Cross-reference: `workspaceFlow/id-plugin/PLAN.md` and `workspaceFlow/memory/2026-07-05-feature-checklist-active.md`.

---

## 2026-12-23 — ID enrollment restyled to match main app

**Commit:** `00d17fa` — pushed to `origin/main`, remote verified matching.

Restyled all four ID enrollment files to match the main app's color scheme and GUI:
- `src/plugins/id/components/EnrollmentStepOne.tsx` — `bg-gray-800`/`border-gray-700` dark card on `bg-gray-900` page, `text-white` labels, `bg-gray-700`/`border-gray-600` shadcn `Input`s, green-600 primary button, shadcn `Checkbox` for mandatory backup confirmation, `Alert` for errors, lucide icons.
- `src/plugins/id/components/EnrollmentStepTwo.tsx` — same dark-card convention; green-600 "Generate My ID", outline "Back".
- `src/plugins/id/components/EnrollmentComplete.tsx` — dark-card layout; private/public key downloads, encrypted backup opt-in with 3-key warning, all using shadcn `Button`/`Input`/`Label`/`Card`/`Checkbox`/`Alert`.
- `src/plugins/id/IdEnrollmentPage.tsx` — unchanged (orchestrator only; no direct DOM).

All prior logic preserved unchanged (mandatory step-1 backup, mandatory private-key download, 3-key 2-of-3 Shamir encrypted backup opt-in, Supabase `id_users` persistence, env-var creator + platform keys).

Verification:
- `tsc --noEmit`: clean, no output.
- `npm run build`: passes (1912 modules transformed; chunk-size warnings only).

## 2026-12-23 (later) — Checkbox + username uniqueness fixes

**Commit:** `55ccbc2` — pushed to `origin/main`, remote verified matching.

Fixed two issues reported after the restyle:

1. **Checkbox not confirming after backup download** (`EnrollmentStepOne.tsx`): `downloadBackup()` now calls `setBackupConfirmed(true)` so downloading the enrollment backup counts as the mandatory confirmation. The checkbox remains independently toggleable (e.g. if the user already holds a backup). The "Continue to Step 2" button is gated on `backupConfirmed` either way.

2. **Username uniqueness + plain-text separation** (`EnrollmentStepOne.tsx`, `id-hash.ts`):
   - `deriveHashOne` no longer takes `username` — it now hashes `firstName + lastName + age + sessionHash` only. The username is kept separate from hashed PII and stored plainly in `id_users.username` only.
   - `handleUsernameBlur` now performs a real case-sensitive Supabase lookup against `id_users` (`username = $1`, Postgres `=` is case-sensitive; scoped to `sheet_id` when a guest sheet exists) and returns `taken` / `available`. Falls back to `available` with a console error if RLS/schema isn't wired yet (ID-11 read policy pending).
   - Variations are treated as distinct IDs ('John' ≠ 'john'); exact duplicates are rejected.
   - Backup file name is prefixed with the username: `id-backup-<username>.json`.

## 2026-12-23 (later) — Workflow docs wired into CLAUDE.md entry point

**Commit:** `3631d86` — pushed to `origin/main`, remote verified matching. Working tree clean.

- `CLAUDE.md` routing table now lists the workflow files so they're discoverable from the entry point read every task:
  - `workspaceFlow/id-plugin/PLAN.md` — ID plugin plan
  - `workspaceFlow/STANDARDS.md` — standards/rules
  - `workspaceFlow/memory/2026-07-05-feature-checklist-active.md` — active feature checklist
  - `workspaceFlow/memory/2026-12-23-progress-log.md` — this progress log
- `STANDARDS.md`: replaced stale "grok branch" with "active working branch."
- `README.md`: replaced stale "`claude` branch" with "active working branch."
- Swept repo for `grok branch`/`claude branch` — none remain.

Checklist status (`2026-07-05-feature-checklist-active.md` Phase 0):
- [x] ID-1 through ID-8 implemented
- [x] ID-9 Build verification — passes
- [x] ID-10 Commit + push ID changes — `00d17fa`, `55ccbc2`
- [ ] ID-11 Supabase RLS attendee INSERT on `id_users` — pending
- [ ] ID-12 Per-sheet third-party key picker — pending (PLAN.md long-term)

Next up when work resumes: ID-11 (attendee INSERT RLS policy on `id_users`), then ID-12 if needed.

---
