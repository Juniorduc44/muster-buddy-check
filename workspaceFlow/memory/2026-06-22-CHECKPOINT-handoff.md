# CHECKPOINT / HANDOFF — 2026-06-22 (QR scanner still failing on phone)

_For the next Claude instance / next session. Read CLAUDE.md first, then this._

## TL;DR
The QR **receipt scanner** (creator Results page → "Scan a receipt QR") still does not
work on the user's phone. We've shipped several fixes to `main` but the camera has not yet
been confirmed working. We were mid-diagnosis using an on-screen debug log over a tunnel
when the user stopped for the night. **Next step: get the on-screen debug-log output from
the user's phone, then fix based on what `scanner.start()` actually does.**

User's device: **Firefox** (mobile). Note: Firefox has **no `BarcodeDetector` API**, so
qr-scanner falls back to its jsQR WebWorker engine — that's expected, not the bug.

## What SHIPPED to main (live on Netlify) this arc
All selective-merged to `main`, build-clean. Releases: `v4.2.1` is the last tagged release;
the QR work below is **committed to main but NOT yet tagged** (waiting on phone confirmation).
1. `510d48c` — Receipt QR was **inverted/low-contrast** (light-green modules on near-black);
   no decoder reads that. Changed receipt QR to **black-on-white** (`AttendancePage.tsx`),
   and replaced the third-party `api.qrserver.com` sheet-QR call with **local** `qrcode`
   generation (`QRCodePage.tsx`). No data harvesting; all QR gen on-device.
2. `76fee6e` — Swapped scanner from native BarcodeDetector + `@zxing/browser` to
   **nimiq/qr-scanner** (`qr-scanner` v1.4.2, MIT). On-device WebWorker, tries normal AND
   inverted. Removed `@zxing/*`; bundle ~1006 kB → ~577 kB. `QrScannerModal.tsx`.
3. `c6c4e5d` — Removed stale `bun.lock` + `bun.lockb` (build uses npm/`package-lock.json`).
4. `20e280a` — Scanner no longer hangs silently on "Starting camera…": waits for the
   portaled `<video>`, checks `hasCamera()`, 8–12s watchdog, maps `NotAllowedError` /
   `NotFoundError` / insecure-context to clear messages + upload fallback. Restored autoPlay.

## WIP on `claude` ONLY (NOT on main) — the debug build
- `feaf360` — **DEBUG build of `QrScannerModal.tsx`**: mirrors every camera-startup step to
  an on-screen green "Debug log" panel (because phone consoles are invisible). Logs:
  `secureContext`, `mediaDevices`, `BarcodeDetector in window`, video-ref readiness,
  `hasCamera`, `constructing`, `calling scanner.start()`, then `resolved ✓` /
  `start() THREW name=…` / `WATCHDOG (12s)`. **This is diagnostic scaffolding — do NOT ship
  to main as-is.** Once the camera is confirmed working, trim back to a quiet production
  version (keep the error handling from `20e280a`, drop the on-screen log + verbose lines).

## Where the user got stuck tonight (the actual symptom)
- Original report: camera stuck on "Starting camera…", never turns on; photo upload also failed.
- Tested on **Netlify (HTTPS)** — so it's NOT an insecure-origin problem.
- We never got the debug-log output: the user was still at the **Google login** screen.
  The console messages they pasted (Self-XSS warning, Firefox fingerprint-protection notice,
  `play.google.com/log` CORS block) are all **harmless** and unrelated to the scanner.

## Tonight's test harness (TORN DOWN — must recreate next time)
Because this workspace is a **remote container** (only IP `172.17.0.2`, a Docker bridge), the
phone can't reach the local dev server directly, and the camera needs HTTPS. We used:
- `vite preview` serving the prod `dist/` on **:8081** (port 8080 was already taken by another
  process). Dev server was too slow over the tunnel (unbundled ESM) — **use `vite preview`
  on the prod build, not `npm run dev`.**
- `cloudflared` quick tunnel (binary at `/tmp/cloudflared`, downloaded from GitHub releases;
  `--no-autoupdate`) → ephemeral `https://*.trycloudflare.com` URL. **URL changes every run.**
- Google OAuth bounces off random tunnel domains, so we **whitelisted the tunnel URL in
  Supabase Auth `uri_allow_list`** via the Management API. **This has been REVERTED tonight**
  (no trycloudflare entry remains). Next run: add the NEW tunnel URL the same way, then
  remove it after. Alternatively, the app supports **email/password** login
  (`signInWithPassword` in `AuthContext.tsx`) which needs NO redirect — simplest on a tunnel.
- All processes (cloudflared, vite preview) are **stopped**. `/tmp/cloudflared` still on disk.

### To rebuild the harness next session
1. `npm run build` (dist/ already has the debug scanner on `claude`).
2. `npx vite preview --host 0.0.0.0 --port <free port>` (check 8080/8081 first).
3. `/tmp/cloudflared tunnel --url http://localhost:<port> --no-autoupdate` → grab the URL.
4. Confirm app loads through tunnel (`curl` it; check not "Blocked request" — Vite 5.4.10
   doesn't host-block, fine).
5. EITHER add tunnel URL to Supabase `uri_allow_list` (GET config, append
   `https://<tunnel>/**`, PATCH) OR tell user to log in with email/password.
6. User: login → Results → Scan → read back the on-screen Debug log.

## Leading hypotheses for the camera hang (Firefox mobile, HTTPS)
- Firefox camera **permission** was previously denied/blocked for the site → would now show
  `NotAllowedError` (the new build surfaces it). Check Firefox site-permissions.
- `getUserMedia` constraint or the jsQR **worker chunk** failing to load → watchdog fires.
- The old build's silent `if(!video) return` (already fixed in `20e280a`/`feaf360`).
The debug log will disambiguate in ONE round — don't guess further without it.

## CLEANUP / OUTSTANDING
- [ ] Get debug-log output from user's phone → fix camera → confirm working.
- [ ] Then trim the debug scaffolding out of `QrScannerModal.tsx` and ship the clean version
      to main; tag **v4.2.2**.
- [ ] Supabase `uri_allow_list`: already reverted tonight (verify no `trycloudflare` entry).
- [ ] User to **revoke `SUPABASE_ACCESS_TOKEN`** (sbp_) at supabase.com/dashboard/account/tokens
      and remove the line from `.env` (still pending from the v4.2.1 work; auto-expires ~1 day).
- [ ] `/tmp/cloudflared` binary can be left or deleted.

## Workflow rules (from CLAUDE.md — follow exactly)
- All work on `claude`. App changes reach `main` ONLY via selective
  `git checkout main && git checkout claude -- <paths>`. `workspaceFlow/` + `CLAUDE.md`
  NEVER go to main. Commit footer:
  `Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>`.
- `.env` is gitignored; never commit it or the token. Management API pattern + project ref
  (`ypvoijfxlfxiyoekxgzx`) and anon key details: see
  [[2026-06-22-public-private-toggle-and-anon-signin-fix]] and
  [[2026-06-22-qr-scan-rootcause-and-on-device-generation]].
</content>
