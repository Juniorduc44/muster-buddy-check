# Sheet Customization & Comparison Plan

_Status: active · 2026-07-05 · Phase 1 shipped to `main`; remaining slices per checklist_

## North Star

MusterSheets stays a **privacy-first, low-barrier QR/link check-in tool**. Attendees never need an account. Creators own their data via Supabase RLS. Receipt verification stays **creator-only**. New capabilities should extend “a sheet” as a configurable response surface — attendance, RSVP, simple votes, feedback — without becoming a full form-builder or paid ticketing product.

**Design guardrails (non-negotiable):**

| Principle | What it means in practice |
|-----------|--------------------------|
| Low barrier | QR scan → submit in &lt;30s on mobile; no app install, no attendee login |
| Privacy | PII visible only to sheet creator; no public verify route; minimal data collection |
| RLS-first | Every new column/table gets explicit policies; never “open SELECT by hash” |
| On-device where possible | QR gen/scan stays client-side; no third-party image APIs |
| Incremental slices | Ship one checklist item at a time; selective-merge to `main` |

---

## Phase 1 — Name mandate toggle ✅ SHIPPED (`87b10fc`)

**User need:** Facilitators feel first/last name are always mandatory even when identity doesn’t matter (polls, anonymous feedback, headcounts).

**Shipped:** Create/Edit **Require attendee name** switch; Attendance respects `required_fields`; **Unnamed response** in Results/verify/CSV. Rollback tag: **`v4.3.0`**.

Details → [active checklist Phase 1](./2026-07-05-feature-checklist-active.md) · [memory note](./2026-07-05-phase1-name-mandate.md)

---

## Next up: Sheet field editing (Phase 3 on checklist)

**User need:** Beyond turning names on/off, creators should **choose which fields** appear on a sheet and **mark each required or optional** when collecting responses.

| Slice | What |
|-------|------|
| Field picker | Add/remove predefined fields (email, phone, rank, etc.) on Create + Edit — partial UI exists via `FIELD_OPTIONS`; checklist **#11** productizes parity and copy |
| Per-field required | Included field ≠ always required; checklist **#12** |
| Custom Q + choice | Checklist **#13–#14** |

Entry correction for submitted rows → Phase 5 checklist **#19–#21** (creator-only edit on Results).

---

## Phase 1 implementation notes (archived)

### Implementation analysis

**Option A — Reuse `required_fields` (Ponytail pick for slice 1)**

| Touch | Change |
|-------|--------|
| `src/data/preloaded-sheets.tsx` | Remove `required: true` lock on `first_name` / `last_name` |
| `CreateSheetModal` / `EditSheetPage` | Allow toggling name fields off; label: “Require attendee name” or per-field toggles |
| `AttendancePage` | Render only fields in `sheet.required_fields`; `required` attr follows array membership; drop hardcoded `!formData.first_name \|\| !formData.last_name` gate |
| `ResultsPage` + verify UI | Display `formatAttendeeName(record)` → `"Unnamed response"` when both empty |
| CSV export | Keep empty cells for name columns (already mostly there) |
| DB | **No migration** — insert `''` into non-null `first_name` / `last_name` columns |

**Option B — `name_required boolean` on `mustersheets`**

Better if UX is “fields always visible but optional.” Costs a migration, type regen, and parallel logic alongside `required_fields`. Defer unless user wants visible-optional names.

**Privacy note:** Empty names improve anonymity but receipts still bind to a row hash — creator can still prove attendance without knowing identity. Good fit.

---

## RSVP Sign-Up Tools (user-approved on active checklist)

Natural extension: same QR flow, different **response shape**.

### Minimal RSVP slice (fits privacy model)

1. **Sheet setting** `sheet_mode`: `checkin` \| `rsvp` (default `checkin`) — or RSVP template preset only at first.
2. **Attendee fields:** `rsvp_status` (`yes` \| `no` \| `maybe`), optional `guest_count` (integer 0–N).
3. **Storage:** New nullable columns on `musterentries` *or* `jsonb` `extra_responses` on entry (ponytail: columns first for CSV clarity).
4. **Attendance page:** Replace/sign-in form with RSVP form when mode is `rsvp`; still no account.
5. **Results:** Summary row — “12 Yes · 3 Maybe · 5 No · 18 guests”; per-row detail for creator.
6. **RLS:** Same INSERT/SELECT policies — no new public surfaces.

### RSVP stretch (later checklist / suggestions)

- Slot quantity limits per option (needs `sheet_capacity` + counted subquery policy)
- Waitlist when full
- Email reminders (needs consent + Supabase Edge/cron — higher trust boundary)

**Avoid early:** Payment, calendar sync, mass email — different product, higher compliance surface.

---

## Current App Capabilities (baseline)

- Public QR/link sign-in, no attendee account
- Creator-owned sheets, Supabase RLS, public/private submission toggle
- Preset templates, predefined fields via `required_fields`
- Expiration, active/inactive, CSV export, receipt hash + creator verify (per-sheet + global header)
- On-device QR generation and receipt scanning (`qr-decode.ts`, `VerifyReceiptModal`)

**Gaps:** Per-field required/optional not fully productized; no creator-authored questions; no choice/RSVP/rating types; no aggregate summaries; no creator entry edit UI; weak duplicate-response control; Policy 4 anon UPDATE exposure still open.

---

## Comparison Chart

| Product type | Examples | Their strength | MusterSheets today | Gap | Add if… | Don’t add if… |
|--------------|----------|--------------|-------------------|-----|---------|---------------|
| General forms | Google Forms, MS Forms | Arbitrary questions, branching, summaries | Fixed fields, CSV | Custom Qs, required toggles, summaries | Need feedback/votes without rebrand | Scope becomes “form builder” |
| Live polling | Slido, Poll Everywhere | Live charts, Q&A upvotes | QR + row storage | Choice fields + totals | Meetings need instant counts | Building presentation mode |
| Event check-in | Eventbrite | Tickets, paid registration | QR check-in + receipts | Lookup, capacity | Free events, simple lists | Payments/tickets |
| Time/attendance | Jibble | GPS, biometrics, timesheets | Timestamp + receipt | Kiosk, check-out | Shift/class duration | Location/biometrics (trust risk) |
| RSVP/sign-up | SignUpGenius | Yes/No/Maybe, slots, waitlist | Title + link + rows | RSVP status, guest count, limits | Events need headcount before day-of | Full scheduling suite |

---

## Implementation Roadmap (phased)

### Phase 1 — Name mandate toggle ✅ *shipped `87b10fc`*

Require-attendee-name switch; unnamed fallbacks; Results/verify/CSV updates.

### Phase 2 — RSVP *(active checklist #6–10)*

RSVP mode, status + guest count, results summary.

### Phase 3 — Sheet field editing & control *(active checklist #11–14)*

Field include/exclude on create/edit; per-field required/optional; custom short-text + single-choice questions (`extra_responses jsonb` migration).

### Phase 4 — Anonymous mode *(active checklist #15–18)*

Anonymous preset; receipt/results copy; creator docs.

### Phase 5 — Creator entry edit *(active checklist #19–21)*

Edit submitted row fields from Results; creator-only RLS.

### Phase 6 — Privacy & anti-abuse *(suggestions backlog)*

Tighten Policy 4 hash UPDATE; soft one-response-per-device; optional email soft-lock.

### Phase 7 — Advanced *(mostly suggestions backlog)*

Multi-select, ranking, rating, waitlist, check-out duration, live board; RSVP capacity limits.

---

## Product Language

Prefer: **sheet**, **collect responses**, **questions**, **choices**, **responses**, **results**.

Avoid: “polling app,” “survey platform,” “registration system.”

---

## Per-Feature Privacy / Implementation Notes

| Feature | Privacy impact | Implementation sketch |
|---------|----------------|----------------------|
| Name optional | ↑ anonymity option | `required_fields` only; empty string insert |
| Custom text Q | Creator sees answers | `jsonb` on entry or child `musterresponses` table + RLS via sheet ownership |
| Single-choice | Low PII; aggregate safe | Store choice key in `jsonb`; Results computes counts client-side from loaded rows |
| RSVP | Medium (intent + guests) | Enum column; summary in Results; same RLS |
| Anonymous mode | ↑ no name/email collected | Hide identity fields; optional `display_label` on receipt (“Response #42”) |
| Public results | ↓ can leak totals | Default off; creator-only; if enabled, totals only — never row-level public |
| One-response lock | Anti-spam | `localStorage` sheet+device key (soft); stricter needs attendee auth (harder barrier) |
| Capacity limits | Prevents over-collection | `max_responses` on sheet; INSERT policy WITH CHECK count &lt; max |
| Live results | Exposure during event | WebSocket or poll — defer; static refresh on Results is enough for v1 |

---

## Source Notes

- Google Forms: question types, required, branching — support.google.com/docs
- Microsoft Forms: types, settings, export — support.microsoft.com/forms
- Slido / Poll Everywhere: poll activity types — vendor help centers
- Eventbrite check-in — eventbrite.com/organizer/features
- SignUpGenius: RSVP, quantity limits, export — support.signupgenius.com
- Jibble: QR kiosk — jibble.io/help

**Tracking:** Active work (20 items + ship hygiene) → [`2026-07-05-feature-checklist-active.md`](./2026-07-05-feature-checklist-active.md) · Remaining backlog → [`2026-07-05-feature-suggestions.md`](./2026-07-05-feature-suggestions.md)

**2026-07-05 scope additions:** Promoted suggestions #1–#4; creator-only entry edit (#18–20); attendee self-edit deferred; sheet clone (#5) already shipped in `MusterSheetCard`.