# Receipt QR didn't scan — root cause + on-device QR generation

_Logged: 2026-06-22 · Workspaces: frontend_

## Symptom
Creator-only receipt verification (Results page → "Scan a receipt QR") never
registered: live camera looked but didn't decode, and uploading a photo / a
high-quality screenshot of the receipt also failed.

## Root cause — the QR, not the scanner
The receipt QR (`AttendancePage.tsx`) was generated with **inverted, low-contrast
colors**: `dark: '#10B981'` (light green modules) on `light: '#1F2937'` (near-black
background). QR decoders assume the standard convention — **dark modules on a light
background**. The scanner's primary path is the native `BarcodeDetector` (made
primary in v4.1.1), which does **not** decode inverted (light-on-dark) codes; the
`@zxing/browser` fallback also assumes dark-on-light. So the image itself was
undecodable regardless of scanner quality.

The scanner stack (`QrScannerModal.tsx`: native BarcodeDetector + zxing fallback)
was already correct, open-source, and 100% on-device — left unchanged.

## Fix (v4.2.2 candidate — shipped to main `510d48c`, release tag pending on-device test)
1. **Receipt QR → standard black-on-white** (`dark:'#000000'`, `light:'#FFFFFF'`),
   `width:320`, `margin:4`, `errorCorrectionLevel:'M'` for reliable camera + photo
   scanning. (`AttendancePage.tsx`, in the submitted-receipt block.)
2. **Sheet sign-in QR → generated locally.** `QRCodePage.tsx` previously fetched the
   QR from the third-party `https://api.qrserver.com/...` endpoint, which leaked
   each sheet URL off-device and broke offline. Now generated with the bundled
   `qrcode` package (same dark-on-light settings). `qrCodeUrl` is now a data URL —
   both the `<img src>` and the download-link `href` work unchanged.

No new dependencies (`qrcode` + `@zxing/*` already in package.json). All QR
generation AND scanning now run fully on-device; no third-party data exposure.

## Follow-up: scanner library switch (main `76fee6e`)
The color fix alone didn't satisfy the user ("still failing, use nimiq/qr-scanner").
Replaced the hand-rolled native-BarcodeDetector + `@zxing/browser` scanner in
`QrScannerModal.tsx` with **nimiq/qr-scanner** (`qr-scanner` v1.4.2, MIT):
- Camera: `new QrScanner(video, r => onDecode(r.data), { preferredCamera:'environment',
  highlightScanRegion:true, returnDetailedScanResult:true })` + `start()`/`destroy()`.
- Image: `QrScanner.scanImage(file, { returnDetailedScanResult:true, alsoTryWithoutScanRegion:true })`.
- Decodes on-device in a WebWorker (no network). jsQR engine tries normal AND inverted.
- Vite auto-bundles the worker as a separate chunk (`qr-scanner-worker.min-*.js`) — no
  manual `WORKER_PATH` needed.
- Removed dead deps `@zxing/browser` + `@zxing/library`; main bundle ~1006 kB → ~577 kB.
- `ResultsPage` untouched — modal keeps the same props (`open`, `onOpenChange`, `onDecode`).

## ⚠️ Build-tooling hazard noticed (not yet fixed)
Repo tracks `bun.lock` + `bun.lockb` AND `package-lock.json`. CI (`.github/workflows`)
uses `npm ci`; the bun lockfiles are **stale** (they don't even list `@zxing`, which the
live site was using) — so the live build clearly uses npm/`package-lock.json`. The stale
bun lockfiles are a latent footgun if Netlify/anyone ever switches to bun. Worth deleting
or regenerating them in a future cleanup.

## Verification status
Build passes; worker chunk emits correctly. Real camera scan can only be confirmed on the
live HTTPS site (Netlify) on a phone — handed to the user to test. Tag `v4.2.2` once confirmed.

See also [[2026-06-22-public-private-toggle-and-anon-signin-fix]].
