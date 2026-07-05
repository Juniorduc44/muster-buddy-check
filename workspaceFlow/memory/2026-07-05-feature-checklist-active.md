# Feature Implementation Checklist (Active)

_Last updated: 2026-07-05 · Final approved backlog — check off as shipped to `main`_

Reference plan: [`2026-07-05-sheet-customization-and-comparison-plan.md`](./2026-07-05-sheet-customization-and-comparison-plan.md)

---

## Phase 1 — Name mandate toggle (recommended first slice)

- [x] **1. Require-attendee-name control** — Toggle in Create Sheet + Edit Sheet (reuse `required_fields`; names togglable like other fields)
- [x] **2. Enabled behavior** — When names in `required_fields`, keep current required first/last UX on Attendance page
- [x] **3. Disabled behavior** — When names absent from `required_fields`, hide name inputs; allow submit without names
- [x] **4. Results & verify display** — Show **"Unnamed response"** when both names empty (Results table, verify match card)
- [x] **5. CSV export** — Empty name cells export cleanly (no `"undefined"`, no forced placeholder)

---

## Phase 2 — RSVP sign-up tools

- [ ] **6. RSVP sheet mode** — Sheet setting or template (`checkin` vs `rsvp`) on create/edit
- [ ] **7. RSVP attendee form** — Public page: Yes / No / Maybe (+ optional guest count); no account required
- [ ] **8. RSVP data model** — Store `rsvp_status` and `guest_count` (migration + `types.ts` + RLS review)
- [ ] **9. RSVP results summary** — Creator Results: counts (Yes / No / Maybe / total guests) + per-row detail
- [ ] **10. RSVP CSV export** — Include status and guest count columns

---

## Phase 3 — Field control (from suggestions #1–#3)

- [ ] **11. Per-field required/optional** — Creator marks each predefined field (email, phone, rank, etc.) required or optional independently in create/edit; Attendance form `required` attr follows config
- [ ] **12. Custom short-text question** — One creator-defined question per sheet (e.g. “Dietary restrictions?”); store answer in `jsonb` `extra_responses` or dedicated column; creator-only in Results/CSV
- [ ] **13. Single-choice question + totals** — One creator-defined choice question (fixed options list); store selected option key; Results shows bar/count/% for creator; row detail still creator-only

---

## Phase 4 — Anonymous response mode (suggestion #4)

See **“What anonymous mode is”** below before building.

- [ ] **14. Anonymous sheet preset/toggle** — Creator enables “collect without identity”; auto-removes name/email/phone from `required_fields` and hides identity inputs on Attendance page
- [ ] **15. Anonymous receipt copy** — Post-submit receipt shows non-identifying label (e.g. “Response recorded” + hash) instead of “Thank you {first_name}”
- [ ] **16. Anonymous Results labels** — Rows without identity show “Anonymous response #&lt;n&gt;” (stable per row, not public); verify still works via hash
- [ ] **17. Anonymous docs in UI** — Short creator note: receipts still prove attendance to **you**; anonymity is from other attendees/public, not from creator verify

---

## Phase 5 — Creator-only entry edit

**Scope decision (2026-07-05):** No attendee self-edit (even for logged-in users). Only the **sheet creator** may correct a row. Keeps RLS simple and control on creator side.

- [ ] **18. Edit entry on Results** — Creator can open/edit a row (names, optional fields, RSVP status, custom answers) from Results page
- [ ] **19. Edit entry RLS** — Reuse existing “Creators UPDATE their sheet's entries” policy; no new anon/authed attendee UPDATE path
- [ ] **20. Edit entry audit** — Optional `updated_at` on row or toast “Entry updated” (no full audit log required for v1)

---

## Ship hygiene (each phase)

- [ ] Migration applied to live Supabase (when schema changes)
- [ ] `npm run build` + manual mobile test on Netlify
- [ ] Selective merge to `main` (app paths only)
- [ ] Memory note flipped to **DONE** with commit hash

---

## What “anonymous response mode” (#4) actually is

**It is not** a cryptographic anonymity guarantee or a way to hide data from the sheet creator.

**It is** a sheet configuration that:

1. **Stops collecting identity** — Name, email, phone (and similar) are not shown on the public Attendance form and are stored empty or omitted.
2. **Keeps the QR/link flow** — Attendee still scans, submits once, gets a receipt hash (proof to creator).
3. **Keeps creator verify** — You can still scan the receipt QR and match it to a row on **your** sheet (same as today).
4. **Limits exposure** — Other attendees never see a list; there is no public results page; optional fields aren’t collected so less PII sits in the DB.

**Good for:** headcounts, quick polls, “submit feedback without name,” classroom clickers where identity doesn’t matter.

**Not good for:** hiding responses from the organizer, legal whistleblower anonymity, or preventing the creator from knowing someone checked in (the receipt + row still exist).

**Different from name-optional (Phase 1):** Name-optional lets creator turn off names but leave email/phone. Anonymous mode is a **preset** that strips identity fields together and adjusts copy/receipt UX for a clear “we’re not asking who you are” experience.

---

## Already in the app (not on checklist)

- **Sheet duplicate/clone** — `MusterSheetCard` → “Clone sheet” copies title, description, `required_fields`, `time_format`, `expires_at` to a new sheet. Suggestion #5 was backlog redundancy; no new work unless clone should also copy `is_public`, RSVP mode, etc. after those features ship.