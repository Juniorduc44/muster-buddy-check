# Phase 1 — Name mandate toggle

_Logged: 2026-07-05 · Status: **DONE** · `main` @ `87b10fc`_

## Shipped
- `src/lib/attendee-display.ts` — `sheetRequiresName`, `setNameFieldsRequired`, display/CSV formatters
- Create/Edit: **Require attendee name** switch — enable or disable mandatory first/last name via `required_fields`
- Attendance: only renders `required_fields`; submit validates those fields only
- Results + Verify: **Unnamed response** display; CSV Name column empty when no name

## Revert checkpoint
Pre–Phase 1 working app (scanner + global verify): git tag **`v4.3.0`** on `main`.

```bash
git checkout main && git reset --hard v4.3.0 && git push --force-with-lease origin main
```