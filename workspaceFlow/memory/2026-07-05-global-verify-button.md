# Global Verify button on dashboard header

_Logged: 2026-07-05 · Workspaces: frontend + data-security · Status: **DONE**_

## Request
Logged-in creators need a **Verify** button on the main dashboard header (next to the
mobile menu) to scan/paste any receipt QR without opening a specific sheet's Results page.

## Model (unchanged security)
- Still **creator-only** — no public verify route.
- Lookup: `musterentries` filtered by `attendance_hash`, joined to `mustersheets(name)`.
- RLS Policy 5 returns rows only when `mustersheets.creator_id = auth.uid()`.
- No new query surface beyond what owners already have on Results.

## Implementation
- `src/lib/verify-receipt.ts` — `parseReceiptHash`, `fetchCreatorReceiptIndex`, `lookupInReceiptIndex`
- `src/components/VerifyReceiptModal.tsx` — scan/paste UI (reuses `QrScannerModal`)
- `src/components/Header.tsx` — **Verify** button when `user && !isGuest` (mobile + desktop)

Per-sheet verify on `ResultsPage` unchanged (local match against loaded records).

## Fix (2026-07-05) — global verify returned "Could not look up"
**Cause:** Global path used a one-off PostgREST query (`.eq('attendance_hash', hash)` +
`mustersheets` embed + `.maybeSingle()`). That differed from the working per-sheet path
(in-memory `records.find` with **case-insensitive** compare). The API query could error
(embed/`maybeSingle` quirks) or miss on case — per-sheet never had that problem.

**Fix:** On modal open, load all creator entries (same RLS as Results), build a
`Map<lowercaseHash, entry+sheetTitle>`, verify via O(1) dictionary lookup — identical
logic to per-sheet verify, scoped to all owned sheets.

## Fix (2026-07-05) — "Could not load your attendance records"
**Cause:** Index query used `mustersheets.name`; schema column is **`title`**. PostgREST
error on modal open before any hash lookup.

**Fix:** `select('id, title')` + display `mustersheets.title`. Added `src/lib/app-log.ts`
(localStorage ring buffer + download from verify error panel) for field troubleshooting.

## Ship status
All app changes on **`main`** through `3b4ee55` (live via Netlify).