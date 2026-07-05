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
- `src/lib/verify-receipt.ts` — `parseReceiptHash`, `lookupCreatorReceipt`
- `src/components/VerifyReceiptModal.tsx` — scan/paste UI (reuses `QrScannerModal`)
- `src/components/Header.tsx` — **Verify** button when `user && !isGuest` (mobile + desktop)

Per-sheet verify on `ResultsPage` unchanged (local match against loaded records).