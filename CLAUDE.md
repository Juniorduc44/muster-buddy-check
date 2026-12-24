# Muster Buddy Check — Workspace Map

**MusterSheets / Muster Buddy Check** — a public, QR-based attendance web app. Attendees scan a QR code or open a link and sign in with no account; organizers create sheets, view results, and verify signed receipts. Live on GitHub Pages (`juniorduc44.github.io/muster-buddy-check`) and Netlify.

> **Branch note:** `blender_concepts` is a concept/exploration branch. It carries no app source (`src/`), no Supabase schema (`supabase/`), no build configs, no CI/deploy pipelines, and no public assets (`public/`). Nothing deploys from here. App source and deployment live on `main`. This branch holds concept work (3D models, renders, design explorations) plus shared workflow memory.

**Stack:** Vite · React 18 + TypeScript · React Router · TanStack Query · Tailwind + shadcn-ui (Radix) · Supabase (Postgres + RLS + Edge Functions) · `qrcode`. Path alias `@/` → `src/`. Dev server runs on port **8080**.

## Read this map first on every task, then route:

| Task | Read context | Work in | Reference docs |
|------|--------------|---------|----------------|
| UI, components, pages, styling, routing | `workspaceFlow/frontend/CONTEXT.md` | `src/` — **absent on this branch** | `knowledge/react/`, `knowledge/tailwind-shadcn/` |
| DB, RLS, auth, edge functions, hashing | `workspaceFlow/data-security/CONTEXT.md` | `supabase/`, `*.sql`, `scripts/` — **absent on this branch** | `knowledge/supabase/` |
| Build, deploy, CI, env vars | `workspaceFlow/ops/CONTEXT.md` | `vite.config.ts`, `deploy.sh`, `.github/`, `package.json` — **absent on this branch** | `knowledge/vite/` |
| Recall or add documentation | `workspaceFlow/knowledge/INDEX.md` | `workspaceFlow/knowledge/` | — |
| Workflow docs — plan, standards, checklist, progress log | `workspaceFlow/id-plugin/PLAN.md`, `workspaceFlow/STANDARDS.md`, `workspaceFlow/memory/2026-07-05-feature-checklist-active.md`, `workspaceFlow/memory/2026-12-23-progress-log.md` | — | — |

## Rules
- **Memory before web.** Check `workspaceFlow/knowledge/INDEX.md` before searching the internet. If a needed doc is missing, fetch it from the official source, save it under `knowledge/<tech>/`, and add a line to `INDEX.md`. Local + GitHub are the memory — don't re-search what's already cached.
- **Main stays clean.** All of `workspaceFlow/` plus this `CLAUDE.md` are workflow memory. They live on the **active working branch** (not `main`) and are **never** merged to `main` unless explicitly directed. Only real app changes (`src/`, `supabase/`, `public/`, configs) go to main. See `workspaceFlow/ops/CONTEXT.md` for the merge procedure.
- Match the surrounding code style. Ask before creating files outside the routed work folder.
- Keep this map to one screen. All detail lives in the workspace `CONTEXT.md` files.

## Naming conventions
- React components `PascalCase.tsx` · hooks `use-kebab.ts(x)` · utils/libs `kebab-case.ts`
- SQL migrations `YYYYMMDD_short_description.sql` in `supabase/migrations/`
- Decision notes `workspaceFlow/memory/YYYY-MM-DD-title.md`
- Cached docs `workspaceFlow/knowledge/<tech>/<topic>.md`

## Absolute Behavioral Rules (merged from WORKFLOW.md)

1. **Never claim an action is done until the tool call returns success.** Narrating a commit, push, or file write before the tool responds is a violation. Only say "done" after the tool result confirms it.
2. **If the user has already authorized a task, execute it immediately without asking for confirmation again.** Redundant permission checks waste the user's time. Authorization given once is authorization to complete.
3. **When editing any file, scan the entire file for the same class of issue in one pass before pushing.** Fixing one instance and missing identical instances in the same file is a quality failure.
4. **Platform-specific fixes must be documented with context explaining why they exist**, so future deployments on different platforms are not broken by them.
5. **GitHub is the only place code changes happen.** Cloudflare and Netlify are read-only for deployment status. No AI agents, no build triggers, no config changes from those platforms. All programming is done through GitHub or Grok Bot.
6. **Grok Connect is the redundant tool path.** If one connector is unavailable, immediately try the alternative before telling the user tools are locked. Tool access is always available through at least one path.
7. **When the user asks for a script, deliver it in a clean copyable block with zero surrounding prose.**
8. **After every push to main, verify the remote reflects the change by reading it back before reporting success.**
9. **This file (CLAUDE.md) is the single entry point for AI behavior on this project.** Any AI assistant starting work on this repo reads this file first, alongside STANDARDS.md and MAIN_PROMPT.md.
10. **Never repeat code content in responses.** Do not echo back file contents, code snippets, or script text that was already delivered or written to a file. State what changed and where; the file itself is the record.

_Last updated: 2026-12-23_