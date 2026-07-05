# Feature Suggestions (Backlog)

_Last updated: 2026-07-05 · Top 15 candidates — **not** on active checklist until user approves_

Pick any to move onto [`2026-07-05-feature-checklist-active.md`](./2026-07-05-feature-checklist-active.md).

| # | Suggestion | Why it fits MusterSheets | Privacy / barrier notes | Effort |
|---|------------|--------------------------|-------------------------|--------|
| 1 | **Per-field required/optional** (predefined fields) | Extends `required_fields` without custom schema | Creator chooses minimal PII; attendee still no login | S |
| 2 | **Custom short-text question** (one per sheet) | Feedback, room #, dietary note — still one QR | Answers creator-only via RLS; avoid many free-text fields early | M |
| 3 | **Single-choice question + results totals** | “Which workshop?” / vote — poll behavior inside a sheet | Aggregate totals OK; row detail stays creator-only | M |
| 4 | **Anonymous response mode** | Headcount / sentiment without names | Hide identity fields; shorten receipt copy; document limits | M |
| 5 | **Sheet duplicate / clone** | Repeat weekly formation or class | Copies config not attendees; no new trust surface | S |
| 6 | **Attendee self-edit window** | Fix typo before event ends | Time-boxed UPDATE policy scoped to own row + hash | M |
| 7 | **Check-in kiosk mode** | Tablet at door; creator desk sign-in already partial | Full-screen attend UI; stays on device; no new data | S |
| 8 | **Results headcount widget** | “42 checked in” on Results + dashboard card | Creator-only; no public leaderboard | S |
| 9 | **Export field picker** | CSV columns chooser | Reduces accidental PII export | S |
| 10 | **Soft one-response per device** | Reduce duplicate spam on public sheets | `localStorage` fingerprint — not foolproof, zero login cost | S |
| 11 | **RSVP slot capacity limits** | “20 slots for Yes” before waitlist | INSERT policy WITH CHECK; no over-collection | M |
| 12 | **Tighten anon hash UPDATE policy** | Close Policy 4 `USING (true)` exposure | Scope UPDATE to row just inserted (session/id token) | M |
| 13 | **Multiple-choice (select N)** | “Which topics interest you?” | Store array in `jsonb`; summary counts per option | M |
| 14 | **Check-out timestamp** | Duration for classes/shifts | Second timestamp column; optional on sheet | M |
| 15 | **Post-submit “show totals”** (opt-in) | Attendee sees “42 Yes so far” after RSVP | **Public aggregate only** — off by default; never row data | M |

**Effort key:** S = small slice (1–2 sessions) · M = medium (migration or new UI surface) · L = large (defer)

---

## Intentionally deprioritized (high caution)

- Ranking / Likert / star ratings (UI + summary complexity)
- Live presentation board / WebSocket refresh
- Q&A upvotes (moderation + public display)
- Waitlist automation + email reminders (consent, deliverability)
- GPS / photo / NFC / biometric verification (trust & compliance)
- Paid tickets / Eventbrite-style registration
- Full branching logic like Google Forms
- Public row-level results page (retired `/verify` lesson)

---

## How to promote a suggestion

Reply with numbers (e.g. “add 2, 4, 8 to active”) and they’ll be appended to the active checklist in priority order.