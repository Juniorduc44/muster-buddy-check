# MUSTER_SHEETS.md

Project prompt for muster-buddy-check. Read this after MAIN_PROMPT.md and CLAUDE.md when working on this project.

## What This Project Is

A Vite React frontend with a Supabase backend. The ID enrollment plugin lives in src/plugins/id/. The dashboard is the main app shell. Routing is in App.tsx with lazy-loaded pages wrapped in Suspense.

## Stack and Deploy

- Build: npm run build, output directory dist
- Package manager: npm (packageManager field pinned in package.json) — never bun
- Deploy target: Cloudflare Pages connected to the Juniorduc44/muster-buddy-check GitHub repo, production branch main
- Netlify is legacy read-only for deploy status only — no code changes, no build triggers, no AI agents from that side
- Supabase holds all application data; the frontend is stateless against it

## Known Platform Quirk

Cloudflare's Vite HTML parser rejects literal percent-sign placeholders in index.html (URI malformed). Encode them as percent-two-five for Cloudflare deploys. Netlify substituted env placeholders before parsing, so the raw form was fine there. Any HTML edit must scan the entire file for percent signs in one pass (Rule seven) and apply the encoding consistently.

## ID Plugin State

IdEnrollmentPage.tsx had four unterminated string literals (useState Step values) that were mechanically fixed. Verify no recurrence before touching that file again. The slash id route is lazy-loaded in App.tsx.

## Current Open Item

The IdEnrollmentPage fix and WORKFLOW merge are on main. Confirm the Cloudflare build passes from the latest commit before declaring the migration complete.

_Last updated: 2026-12-23_