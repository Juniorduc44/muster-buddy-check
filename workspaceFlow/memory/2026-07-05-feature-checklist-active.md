# Feature Implementation Checklist (Active)

_Last updated: 2026-07-05 · Approved slices only — check off as shipped to `main`_

Reference plan: [`2026-07-05-sheet-customization-and-comparison-plan.md`](./2026-07-05-sheet-customization-and-comparison-plan.md)

---

## Recommended first slice — Name mandate toggle

- [ ] **1. Require-attendee-name control** — Add toggle in Create Sheet + Edit Sheet (reuse `required_fields`; names togglable like other fields)
- [ ] **2. Enabled behavior** — When names in `required_fields`, keep current required first/last UX on Attendance page
- [ ] **3. Disabled behavior** — When names absent from `required_fields`, hide name inputs; allow submit without names
- [ ] **4. Results & verify display** — Show **"Unnamed response"** when both names empty (Results table, verify match card, receipt-adjacent copy)
- [ ] **5. CSV export** — Empty name cells export cleanly (no `"undefined"`, no forced `" "`)

---

## User-approved — RSVP sign-up tools

- [ ] **6. RSVP sheet mode** — Sheet setting or template (`checkin` vs `rsvp`) on create/edit
- [ ] **7. RSVP attendee form** — Public page: Yes / No / Maybe (+ optional guest count); no account required
- [ ] **8. RSVP data model** — Store `rsvp_status` and `guest_count` (migration + `types.ts` + RLS review)
- [ ] **9. RSVP results summary** — Creator Results: counts (Yes / No / Maybe / total guests) + per-row detail
- [ ] **10. RSVP CSV export** — Include status and guest count columns

---

## Ship hygiene (each item above)

- [ ] Migration applied to live Supabase (if schema change)
- [ ] `npm run build` + manual mobile test on Netlify
- [ ] Selective merge to `main` (app paths only)
- [ ] Memory note flipped to **DONE** with commit hash

---

_Next items come from [`2026-07-05-feature-suggestions.md`](./2026-07-05-feature-suggestions.md) after user review._