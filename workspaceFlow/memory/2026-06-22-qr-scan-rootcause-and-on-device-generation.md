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

## Verification status
Build passes. Real camera scan can only be confirmed on the live HTTPS site
(Netlify) on a phone — handed to the user to test. Tag `v4.2.2` once confirmed.

See also [[2026-06-22-public-private-toggle-and-anon-signin-fix]].
