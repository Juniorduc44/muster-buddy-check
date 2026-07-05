# Feature Suggestions (Backlog)

_Last updated: 2026-07-05 (night) · Remaining ideas — **not** on active checklist unless re-promoted_

Active work: [`2026-07-05-feature-checklist-active.md`](./2026-07-05-feature-checklist-active.md)

---

## Promoted to active (2026-07-05)

| # | Suggestion | Active checklist items |
|---|------------|------------------------|
| — | Name mandate toggle | **1–5** ✅ shipped `87b10fc` |
| 1 | Sheet field picker + per-field required/optional | **11–12** |
| 2 | Custom short-text question | **13** |
| 3 | Single-choice + totals | **14** |
| 4 | Anonymous response mode | **15–18** (detail in active checklist) |

---

## Already shipped — no new task

| # | Suggestion | Notes |
|---|------------|-------|
| 5 | Sheet duplicate / clone | **Already in app** — `MusterSheetCard.tsx` `handleCloneSheet` copies sheet config (not attendee rows). Listed in suggestions before codebase was re-checked. Revisit only if clone must copy new fields (`is_public`, RSVP mode, custom questions) after those ship. |

---

## Revised — not on active checklist

| # | Original idea | Decision |
|---|---------------|----------|
| 6 | Attendee self-edit window | **Out of scope for now.** User wants edit limited to **sheet creator** only → active items **19–21**. Logged-in attendee editing their own row deferred. |

---

## Remaining backlog (pick to promote)

| # | Suggestion | Why it fits | Effort |
|---|------------|-------------|--------|
| 7 | Check-in kiosk mode | Tablet at door; full-screen attend UI | S |
| 8 | Results headcount widget | “42 checked in” on Results + dashboard | S |
| 9 | Export field picker | CSV column chooser; less accidental PII export | S |
| 10 | Soft one-response per device | `localStorage` anti-spam; zero login cost | S |
| 11 | RSVP slot capacity limits | Max “Yes” count; INSERT policy guard | M |
| 12 | Tighten anon hash UPDATE policy | Close Policy 4 `USING (true)` exposure | M |
| 13 | Multiple-choice (select N) | Topics pick-many; `jsonb` array + counts | M |
| 14 | Check-out timestamp | Class/shift duration | M |
| 15 | Post-submit public totals (opt-in) | Aggregate only after RSVP; off by default | M |

**Effort:** S = small · M = medium

---

## Intentionally deprioritized

Ranking/Likert, live boards, Q&A upvotes, waitlist+email, GPS/biometrics, paid tickets, full branching, public row-level results.

---

## How to promote

Reply with backlog numbers (7–15) to append to the active checklist.