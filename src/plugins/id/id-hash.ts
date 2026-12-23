/**
 * ID-primary hash module. Self-contained — does not import attendance hash-utils.
 * SHA-256 based, browser-native via WebCrypto.
 */

export function generateSessionHash(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function deriveHashOne(
  firstName: string,
  lastName: string,
  age: number,
  username: string,
  sessionHash: string
): Promise<string> {
  const payload = JSON.stringify({ firstName, lastName, age, username, sessionHash });
  const encoded = new TextEncoder().encode(payload);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function deriveFinalId(
  hashOne: string,
  birthday: string,
  sessionHash: string
): Promise<string> {
  const payload = JSON.stringify({ hashOne, birthday, sessionHash });
  const encoded = new TextEncoder().encode(payload);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function encodeQrPayload(finalId: string): string {
  return finalId; // 64-char hex, fits standard QR
}
