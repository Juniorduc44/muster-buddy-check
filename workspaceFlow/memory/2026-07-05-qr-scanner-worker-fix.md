# QR receipt scanner fix — force jsQR worker (shipped)

_Logged: 2026-07-05 · Workspaces: frontend · Status: **DONE** (main `b3ed6db`, live on Netlify)_

## Symptom
Creator receipt scanner on Netlify: live camera showed preview but never decoded; photo
upload returned "No QR code found" even for clear receipt images (fixture:
`docs/screenshots/qr_scan_00.png`).

## Root cause
1. **BarcodeDetector** (Chrome) — qr-scanner prefers the native API when available. It
   fails on dense 64-char hex receipt QRs while the jsQR worker decodes them reliably.
2. **Dynamic worker import** — production bundle loaded the worker via runtime
   `import("./qr-scanner-worker…")`, which was flaky in some browsers/deploys.

The receipt QR image itself was valid (fixture decodes to
`d557b7479e43d91516393e6c1872d138750b909fb1d69768c862c16148523b42`).

## Fix
- New `src/lib/qr-decode.ts`:
  - `QrScanner._disableBarcodeDetector = true`
  - `QrScanner.createQrEngine` overridden to use static `createWorker()` import
  - `decodeQrImage(file)` tries raw file, loaded image, and resized canvas
- `QrScannerModal.tsx`: uses `decodeQrImage` for uploads; `setInversionMode('both')` after camera start
- `scripts/verify-qr-upload.mjs`: fixture PNG regression test added

## Verification
- `npm run test:qr-upload` passes (includes fixture)
- `npm run build` passes
- User confirmed fix on deployed Netlify build

## Ship notes
Selective-merged to `main` only (`src/lib/qr-decode.ts`, `QrScannerModal.tsx`,
`scripts/verify-qr-upload.mjs`). Workflow memory stays on `grok`/`claude`.