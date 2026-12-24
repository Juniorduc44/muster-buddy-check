# workspaceFlow — how this workspace runs (blender_concepts branch)

This folder is the **workflow memory** for Muster Buddy Check, built on the three-layer folder architecture from the Foundation guides in `guides/`. It exists so any session can pick up accurate context fast and without wasting tokens.

> **Branch note:** `blender_concepts` is a concept/exploration branch. It carries no app source (`src/`), no build configs, no CI/deploy pipelines, and no Supabase schema — nothing deploys from here. It exists only to hold concept work (3D models, renders, design explorations) plus the shared workflow memory below. The definitive, branch-spanning project progress log lives at `workspaceFlow/memory/2026-12-23-progress-log.md` and is updated on every branch.

## The flow (always starts at the root `CLAUDE.md`)
1. **Layer 1 — the map:** root `CLAUDE.md`. Identity, stack, routing table, naming, rules. Read first, every task.
2. **Layer 2 — the rooms:** one `CONTEXT.md` per workspace. The map routes each task to exactly one.
   - `frontend/` — React UI (`src/`) — **not present on this branch**; app source lives on `main`
   - `data-security/` — Supabase, RLS, auth, hashing — **not present on this branch**; lives on `main`
   - `ops/` — build, deploy, CI, env, branch hygiene — **not present on this branch**; no deployment occurs here
3. **Layer 3 — the tools:** skills/docs wired in per workspace. The reference library lives in `knowledge/`.

## Supporting folders
- `knowledge/` — cached official documentation + `INDEX.md`. **Check before searching the web.** Each tech folder has a `SOURCES.md` of official URLs to fetch on demand.
- `memory/` — dated decision/finding notes (`YYYY-MM-DD-title.md`). The durable project log.
- `guides/` — the Foundation course PDFs this workflow is built from.

## Operating rules
- **Main stays clean:** everything here + root `CLAUDE.md` lives on the **active working branch** and is never merged to `main`. Only app code ships to main (procedure in `ops/CONTEXT.md`).
- **Branch isolation (golden rule):** `README.md` and any branch-specific assets on `blender_concepts` must **never** be merged to `main` or any other branch. When preparing a pull request from this branch, exclude `README.md` from the changeset. Branch READMEs stay isolated from `main` — this is the golden rule starting with `blender_concepts`.
- **Progress log (shared/definitive):** `workspaceFlow/memory/2026-12-23-progress-log.md` is the one file kept current across all branches. It carries timestamps and commit hashes and is the authoritative record of project progress.
- **Keep it small & current:** `CLAUDE.md` ≤ one screen; each `CONTEXT.md` ≤ one page, 80% about the work; update the `Last updated:` line when you edit one. Grow the library from real tasks, don't bulk-build.