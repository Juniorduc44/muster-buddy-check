# ID Plugin Plan

## Concept

A self-contained plugin under src/plugins/id/ that adds identification to Muster Sheets. Inspired by the AVIGORA zero-knowledge identity concept but built as its own system.

## Architecture

- Plugin folder: src/plugins/id/ with index, routes, placeholder page, read-only hash hook, constants, readme.
- Read-only imports from shared Supabase client and auth context. No writes to existing source.
- Feature flag defaults to off. Dead weight until deliberately enabled.
- Every ID table prefixed id_.
- No merge to main without explicit sign-off.
- Designated crypto library: OpenPGP.js (browser-native, runs entirely client-side; OpenKeychain is Android-only and not usable in-browser).

## Enrollment Flow (Two-Step)

### Step 1: Identity Capture
- Fields: first name, last name, age, username (must be unique).
- App generates a random session hash in the browser.
- Hash one is derived from name + age + username + session hash.
- User can download a backup file of the raw inputs (case-sensitive, includes any accidental capitals).
- Session hash is never stored server-side. Treated as a private key equivalent.

### Step 2: Final ID Generation
- Inputs: hash one (from step 1), exact birthday (not just age), session hash.
- Output: final ID hash, stored server-side as the only persistent identifier.
- The session hash is the secret thread tying both steps. Losing the backup file means the ID is unrecoverable through re-derivation.

## Key Management

- Grok Build holds a controller GPG keypair, simulating the sheet-initiator role. Controller public key: Mobile <juniorduc44@gmail.com>, key ID 14A98FD46796BA5F (ed25519 with cv25519 encryption subkey). Private key is never in the sandbox or the repo.
- Attendee device keys: generated client-side via OpenPGP.js at enrollment. Private key exported as armored file for immediate download; optionally cached encrypted in IndexedDB behind a passphrase. After export, the key lives only on the device.
- Provider keys: generated client-side via OpenPGP.js at sheet creation when the event provider enables the ID requirement. Private key downloaded immediately by the provider; public key written to the sheet record in Supabase for signature verification. Signing an approval unlocks the key locally (re-enter file or passphrase-protected IndexedDB copy) and produces a signature that travels with the approval. The server never holds any provider private key.
- Session hash blobs are encrypted under both the controller public key and the relevant user/provider public key. Either key alone can decrypt (single-key recovery, not threshold).
- Grok Build's controller private key is the single point of failure for all encrypted blobs. Rotation and hardware isolation are mandatory before production.

## Private Key Backup Option (Creation-Time)

- Upon ID creation, the attendee is offered an optional backup of their private key.
- If enabled, the private key is encrypted under two public keys: the attendee's own device public key and the sheet creator's (provider) public key.
- The ciphertext is stored by Muster Sheets. Either party can decrypt independently on their own device.
- This gives the creator a recovery path for attendees who lose their private key file, without the server ever holding plaintext keys.
- The option is off by default; the attendee must explicitly opt in at creation.

## Recovery Flow

1. User loses backup file.
2. User requests re-encrypted session hash blob from Muster Sheets.
3. Muster Sheets (via Grok Build controller key) or the user's device key decrypts it.
4. User recovers access without re-enrolling.
5. If private key backup was opted in, the creator can decrypt the backed-up private key on their device and restore it to the attendee.

## Open Decisions

- Whether to upgrade from single-key to threshold decryption later.
- Key rotation schedule for the controller key.
- Whether the ID card (physical QR) encodes the final hash only or includes a scoped pseudonym.
