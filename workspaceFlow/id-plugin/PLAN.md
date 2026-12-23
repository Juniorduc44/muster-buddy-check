# ID Plugin Plan

## Concept

A self-contained plugin under src/plugins/id/ that adds identification to Muster Sheets. Inspired by the AVIGORA zero-knowledge identity concept but built as its own system.

## Architecture

- Plugin folder: src/plugins/id/ with index, routes, placeholder page, read-only hash hook, constants, readme.
- Read-only imports from shared Supabase client and auth context. No writes to existing source.
- Feature flag defaults to off. Dead weight until deliberately enabled.
- Every ID table prefixed id_.
- No merge to main without explicit sign-off.
- Designated crypto library: OpenPGP.js (browser-native, runs entirely client-side; OpenKeychain is Android-only and not usable in-browser). Threshold encryption implemented via Shamir secret sharing of the private key, with each share encrypted to a separate public key.
- Hash module is ID-primary: src/plugins/id/id-hash.ts owns SHA-256 generation, verification, and QR receipt encoding for the ID system. The existing attendance hash-utils.ts is a separate untouched system — not imported, not depended on. If cross-checking between attendance and ID receipts is ever needed, the ID path stands alone and the attendance path is the optional reference, never the foundation.

## Enrollment Flow (Two-Step)

### Step 1: Identity Capture
- Fields: first name, last name, age, username (must be unique).
- App generates a random session hash in the browser.
- Hash one is derived from name + age + username + session hash.
- User must download a backup file of the raw inputs (case-sensitive, includes any accidental capitals) and confirm via checkbox before proceeding — the backup is mandatory, not optional.
- Session hash is never stored server-side. Treated as a private key equivalent.

### Step 2: Final ID Generation
- Inputs: hash one (from step 1), exact birthday (not just age), session hash.
- Output: final ID hash, stored server-side as the only persistent identifier.
- An OpenPGP keypair is generated client-side. The private key must be downloaded and confirmed via checkbox before the ID can be finalized ("Done" is gated on it). The public key is displayed and downloadable alongside it.
- The session hash is the secret thread tying both steps. Losing the backup file means the ID is unrecoverable through re-derivation.

## Key Management

- Grok Build holds a controller GPG keypair, simulating the sheet-initiator role. Controller public key: Mobile <juniorduc44@gmail.com>, key ID 14A98FD46796BA5F (ed25519 with cv25519 encryption subkey). Private key is never in the sandbox or the repo.
- Attendee device keys: generated client-side via OpenPGP.js at enrollment. Private key exported as armored file for immediate download; optionally cached encrypted in IndexedDB behind a passphrase. After export, the key lives only on the device.
- Provider keys: generated client-side via OpenPGP.js at sheet creation when the event provider enables the ID requirement. Private key downloaded immediately by the provider; public key written to the sheet record in Supabase for signature verification. Signing an approval unlocks the key locally (re-enter file or passphrase-protected IndexedDB copy) and produces a signature that travels with the approval. The server never holds any provider private key.
- Trusted third-party key: an entrusted third party (for AVIGORA-style deployments) holds a third keypair. Its public key participates in threshold encryption of backed-up private keys.
- Private key backups use 2-of-3 threshold encryption: the attendee's private key is split via Shamir secret sharing into three shares. Each share is encrypted to one of three public keys — the attendee's device key, the creator's key, and the Muster Sheets platform key (default second key). Any two shares reconstruct the private key; no single party can open it alone. Muster Sheets stores the three encrypted shares as ciphertext only on Supabase.
- The third key defaults to the Muster Sheets platform public key (`VITE_ID_PLATFORM_PUBLIC_KEY` env var); the creator's key comes from `VITE_ID_CREATOR_PUBLIC_KEY`. Both are read at enrollment time until per-sheet context is wired to the `/id` route.
- The private key download is mandatory at completion: the "Done" button is disabled until the private key is downloaded and confirmed via checkbox.
- Grok Build's controller private key is the single point of failure for session-hash blobs (still single-key there). Rotation and hardware isolation are mandatory before production.

## Configuration

- `VITE_ID_CREATOR_PUBLIC_KEY` — armored OpenPGP public key of the sheet creator (holds key #1 of 3).
- `VITE_ID_PLATFORM_PUBLIC_KEY` — armored OpenPGP public key of the Muster Sheets platform (default key #2 of 3).
- Both are read at enrollment time until per-sheet context is wired to the `/id` route. Without them, the encrypted backup is disabled with a clear config message.

## Creator-Side Third-Party Selection (Sheet Creation)

- Before a creator can accept any attendee private-key backups, they must pre-stage their choice of third-party key holder. This is a mandatory step with no skip.
- The creator's own key is always one of the three threshold participants by default.
- Third-party options presented as checkboxes (not toggles), because presets may be selected:
  - Muster Sheets Key (preset): the platform's own public key, Mobile <juniorduc44@gmail.com>, key ID 14A98FD46796BA5F. Creator contacts the platform owner by phone or email to use this option. Key fingerprint displayed at selection for out-of-band verification.
  - Custom Public Key: the creator pastes any trusted third party's public key (e.g., from a third-party company). Validated on entry.
  - No Third Party: available but gated behind a mandatory warning overlay. The creator must check a confirmation box acknowledging: (1) only the creator can open the backup, (2) if the creator loses access and the client loses theirs, recovery is impossible, (3) only one signature is required, so compromising either the creator's key or the user's key grants full access to the backed-up private key.
- Exactly one third-party choice is required to proceed. The creator cannot move forward without selecting Muster Sheets Key, a custom key, or explicitly accepting the no-third-party warning.

## Private Key Backup Option (Creation-Time)

- Upon ID creation, the attendee is offered an optional backup of their private key.
- If enabled, the private key is split into three Shamir shares and each share is encrypted under a different public key: attendee device, creator, and the Muster Sheets platform key (default third key; custom third party configurable via env).
- The three ciphertexts are stored by Muster Sheets on Supabase. Any two parties cooperating can reconstruct the key; one party alone cannot.
- This removes the single-creator trust problem: a compromised creator cannot unilaterally decrypt an attendee's backed-up key.
- The option is off by default; the attendee must explicitly opt in at creation, with a plain-language warning about the three-party structure.

## Recovery Flow

1. User loses backup file.
2. User requests the encrypted session hash blob from Muster Sheets.
3. Grok Build controller key or the user's device key decrypts it.
4. User recovers access without re-enrolling.
5. If private key backup was opted in, recovery requires two of the three key-holders (attendee device, creator, trusted third party) to cooperate in reconstructing the Shamir shares. No single party can restore the key alone.

## Open Decisions

- Key rotation schedule for the controller key and the trusted third-party key.
- Whether the ID card (physical QR) encodes the final hash only or includes a scoped pseudonym.
- Implementation library for Shamir sharing in-browser (candidate: a vetted JS implementation such as shamir-secret-sharing).
