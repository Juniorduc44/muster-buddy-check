# Feature Implementation Checklist (Active)

_Last updated: 2026-07-05 (night) · Check off as shipped to `main`_

Reference plan: [`2026-07-05-sheet-customization-and-comparison-plan.md`](./2026-07-05-sheet-customization-and-comparison-plan.md)

---

## Phase 0 — ID Plugin: Enrollment & Verification 🔧 IN PROGRESS

**Branch:** `claude-assistant-work` · **Status:** implemented, unstaged, awaiting commit + build verification

- [x] **ID-1. Step-1 enrollment backup mandatory** — Download Backup File + confirmation checkbox gates "Continue to Step 2" (`EnrollmentStepOne.tsx`)
- [x] **ID-2. Keypair generation at completion** — OpenPGP keypair generated client-side; public key derived, displayed, and downloadable (`EnrollmentComplete.tsx`)
- [x] **ID-3. Private key download mandatory** — Download Private Key + confirmation checkbox gates "Done" (`EnrollmentComplete.tsx`)
- [x] **ID-4. Encrypted backup opt-in with 3-key warning** — attendee key + creator key + Muster Sheets platform key; any 2 of 3 recover; plain-language warning (`EnrollmentComplete.tsx`)
- [x] **ID-5. 2-of-3 Shamir threshold encryption** — uses existing `encryptPrivateKeyBackupThreshold` (`id-crypto.ts`)
- [x] **ID-6. Supabase persistence attempted** — writes `id_users` (`encrypted_key_backup`, `public_key`, `final_id_hash`, `hash_one`) when sheet context exists
- [x] **ID-7. Env var config** — `VITE_ID_CREATOR_PUBLIC_KEY`, `VITE_ID_PLATFORM_PUBLIC_KEY` documented in `.env.example`; read in `IdEnrollmentPage.tsx`
- [x] **ID-8. Supabase types** — `id_sheets` and `id_users` added to `src/integrations/supabase/types.ts`
- [ ] **ID-9. Build verification** — `npm run build` passes; `tsc --noEmit` clean
- [ ] **ID-10. Commit + push ID changes** — stage and push `claude-assistant-work`
- [ ] **ID-11. Supabase RLS for attendee INSERT on `id_users`** — migration currently grants creator-only write; attendee INSERT policy needed for server-side saves
- [ ] **ID-12. Per-sheet third-party key picker** — PLAN.md long-term vision (Muster Sheets Key preset / Custom / None with warning) not yet wired; env vars used as interim

**ID plugin notes**
- Deviates from `PLAN.md` original design: mandatory step-1 backup and mandatory private-key download are per-user requirement overrides; third key defaults to platform key (env) rather than Grok Build controller key or creator-selected third party.
- `creatorPublicKey` was a hardcoded `''` placeholder — now reads from `VITE_ID_CREATOR_PUBLIC_KEY`.

---

## Phase 1 — Name mandate toggle ✅ SHIPPED

**On `main`:** `87b10fc` · **Rollback tag:** `v4.3.0` (pre–Phase 1 checkpoint with working scanner + global verify)

- [x] **1. Require-attendee-name control** — Toggle in Create Sheet + Edit Sheet (`required_fields`; enable/disable mandatory first + last name)
- [x] **2. Enabled behavior** — When names in `required_fields`, keep current required first/last UX on Attendance page
- [x] **3. Disabled behavior** — When names absent from `required_fields`, hide name inputs; allow submit without names
- [x] **4. Results & verify display** — Show **"Unnamed response"** when both names empty (Results table, verify match card)
- [x] **5. CSV export** — Empty name cells export cleanly (no `"undefined"`, no forced placeholder)

**Phase 1 ship hygiene**

- [x] No DB migration required
- [x] Selective merge to `main` — `87b10fc`
- [x] Memory note **DONE** — [`2026-07-05-phase1-name-mandate.md`](./2026-07-05-phase1-name-mandate.md)
- [ ] `npm run build` + manual mobile test on Netlify (user to confirm Phase 1 deploy)

---

## Phase 2 — RSVP sign-up tools

- [ ] **6. RSVP sheet mode** — Sheet setting or template (`checkin` vs `rsvp`) on create/edit
- [ ] **7. RSVP attendee form** — Public page: Yes / No / Maybe (+ optional guest count); no account required
- [ ] **8. RSVP data model** — Store `rsvp_status` and `guest_count` (migration + `types.ts` + RLS review)
- [ ] **9. RSVP results summary** — Creator Results: counts (Yes / No / Maybe / total guests) + per-row detail
- [ ] **10. RSVP CSV export** — Include status and guest count columns

---

## Phase 3 — Sheet field editing & control

Creators configure **which** fields appear on a sheet and **whether** each is required — beyond the name-only switch shipped in Phase 1.

- [ ] **11. Sheet field picker (create/edit)** — Creator adds/removes predefined fields (email, phone, rank, unit, badge, age) on Create + Edit; Attendance form renders only selected fields; copy explains “click to include/exclude”
- [ ] **12. Per-field required/optional** — Each included field can be marked required or optional independently (not all-or-nothing); Attendance `required` attr follows per-field config (may extend `required_fields` model or add parallel metadata)
- [ ] **13. Custom short-text question** — One creator-defined question per sheet (e.g. “Dietary restrictions?”); store answer in `jsonb` `extra_responses` or dedicated column; creator-only in Results/CSV
- [ ] **14. Single-choice question + totals** — One creator-defined choice question (fixed options list); store selected option key; Results shows bar/count/% for creator; row detail still creator-only

---

## Phase 4 — Anonymous response mode (suggestion #4)

See **“What anonymous mode is”** below before building.

- [ ] **15. Anonymous sheet preset/toggle** — Creator enables “collect without identity”; auto-removes name/email/phone from `required_fields` and hides identity inputs on Attendance page
- [ ] **16. Anonymous receipt copy** — Post-submit receipt shows non-identifying label (e.g. “Response recorded” + hash) instead of “Thank you {first_name}”
- [ ] **17. Anonymous Results labels** — Rows without identity show “Anonymous response #&lt;n&gt;” (stable per row, not public); verify still works via hash
- [ ] **18. Anonymous docs in UI** — Short creator note: receipts still prove attendance to **you**; anonymity is from other attendees/public, not from creator verify

---

## Phase 5 — Creator-only entry edit

**Scope decision (2026-07-05):** No attendee self-edit (even for logged-in users). Only the **sheet creator** may correct a row. Keeps RLS simple and control on creator side.

- [ ] **19. Edit entry on Results** — Creator can open/edit a row (names, optional fields, RSVP status, custom answers) from Results page
- [ ] **20. Edit entry RLS** — Reuse existing “Creators UPDATE their sheet's entries” policy; no new anon/authed attendee UPDATE path
- [ ] **21. Edit entry audit** — Optional `updated_at` on row or toast “Entry updated” (no full audit log required for v1)

---

## Ship hygiene (Phases 2+)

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
- **Basic field toggles on create/edit** — `FIELD_OPTIONS` grid exists today; Phase 3 **#11–#12** formalizes include/exclude + per-field required as first-class checklist work (not fully productized yet).