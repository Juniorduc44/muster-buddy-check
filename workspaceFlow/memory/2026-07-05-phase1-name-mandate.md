# Phase 1 — Name mandate toggle

_Logged: 2026-07-05 · Status: **DONE** (main after selective merge)_

## Shipped
- `src/lib/attendee-display.ts` — `sheetRequiresName`, `setNameFieldsRequired`, display/CSV formatters
- Create/Edit: **Require attendee name** switch (drives `required_fields` first/last)
- Attendance: only renders `required_fields`; submit validates those fields only
- Results + Verify: **Unnamed response** display; CSV Name column empty when no name

## Revert checkpoint
Pre-Phase-1 working app: git tag **`v4.2.2`** on `main` (scanner + global verify).