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
- `npm run build`: passes (1913 modules transformed; chunk-size warnings only).

## 2026-12-23 (later) — Muster Sheets platform public key wired

**Commit:** `5ad7c57` — pushed to `origin/main`, remote verified matching.

- `.env.example`: `VITE_ID_PLATFORM_PUBLIC_KEY` set to the Muster Sheets platform public key, with Ubuntu keyserver ID `30bd353d4ae68f4646c91e0014a98fd46796ba5f` noted.
- `.env` (local, gitignored): same key for dev.
- `VITE_ID_CREATOR_PUBLIC_KEY` remains a placeholder awaiting the creator's key.

## 2026-12-23 (later) — Creator key choice: generate new or upload (ID-12)

**Commit:** `7e90f89` — pushed to `origin/main`, remote verified matching.

Added `src/plugins/id/components/CreatorKeyPicker.tsx` so the sheet creator can choose a creator key when none is loaded:
- **Generate New Key**: creates an ed25519 OpenPGP keypair client-side, downloads the private key `.asc` for the creator to keep, stores the public key in per-sheet `localStorage` (`id_creator_public_key_<guest_sheet_id>`).
- **Upload Key**: file input accepting `.asc/.pgp/.txt`, validated with `openpgp.readKey` before storing.
- **Change key**: removes the stored key and clears the choice.
- Key choice is scoped per sheet via `guest_sheet_id`; falls back to `VITE_ID_CREATOR_PUBLIC_KEY` env var when nothing stored.
- Wired into `IdEnrollmentPage.tsx`: the picker renders at the completion step when no creator key is configured, replacing the previous static "Configuration missing" alert. Once a key is resolved, `EnrollmentComplete` receives it and the 3-key 2-of-3 Shamir encrypted backup flow is enabled.

## 2026-12-23 (later) — Creator key restricted to sheet creator only (ID-12 refinement)

**Commit:** `546fc88` — pushed to `origin/main`, remote verified matching.

Restricted the creator key create/upload option to the sheet creator only:
- `IdEnrollmentPage.tsx`: uses `useAuth()` + `mustersheets.creator_id` to determine if the current user is the sheet creator. Only the creator sees the CreatorKeyPicker (generate / upload). Regular attendees and guests see an info message that encrypted backup requires the sheet creator to set up a key — they can still complete enrollment without it.
- `IdEnrollmentPage.tsx`: loads the canonical `creator_public_key` from `id_sheets` (DB source of truth), falling back to localStorage then `VITE_ID_CREATOR_PUBLIC_KEY` env var.
- `EnrollmentComplete.tsx`: removed the static "Configuration missing" alert — key setup is now handled by the page-level picker/info card. The encrypted backup checkbox is simply disabled when no creator key is configured.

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
- [x] ID-12 Per-sheet third-party key picker — creator key generate/upload choice implemented; key stored per-sheet in localStorage, env var as fallback

Next up when work resumes: ID-11 (attendee INSERT RLS policy on `id_users`).

## 2026-12-24 — blender_concepts branch cleaned to concept-only

- Removed all main app deployment files from `blender_concepts`: `src/`, `supabase/`, `public/`, `scripts/`, build configs (`vite.config.ts`, `tsconfig*.json`, `eslint.config.js`, `postcss.config.js`, `tailwind.config.ts`, `components.json`), CI/deploy (`.github/`, `deploy.sh`, `wrangler.jsonc`), `.env.example`, `package*.json`, `index.html`, SQL migrations, test HTML, and misc docs (`AGENTS.md`, `CHANGELOG.md`, `MAIN_PROMPT.md`, `MUSTER_*.md`, `NETLIFY_AUTH_TROUBLESHOOTING.md`, `PROJECT_DOCUMENTATION_TEMPLATE.md`, `SUPABASE_SOP.md`).
- Removed main app screenshots from `docs/screenshots/`; kept only `docs/screenshots/id_card_3d.png` (Blender 5.3 Cycles render of the 3D ID card concept) and `docs/models/id_card.blend` (CR80-dimension 3D ID card model).
- Modified `workspaceFlow/README.md` and `workspaceFlow/STANDARDS.md` for concept-branch isolation (golden rule: branch README/assets never merged to `main`).
- Modified root `CLAUDE.md` with branch note and "absent on this branch" markers in the routing table.
- Root `README.md` already carries the branch-isolation golden-rule banner and About this branch section.
- `workspaceFlow/memory/2026-12-23-progress-log.md` remains the definitive, branch-spanning progress log with timestamps and commit hashes.
- Committed as `e76c03e` and pushed to `origin/blender_concepts` (this entry documents that cleanup).

---
