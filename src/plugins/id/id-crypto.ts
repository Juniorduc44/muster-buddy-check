import * as openpgp from 'openpgp';
import { split, combine } from 'shamir-secret-sharing';

/**
 * ID plugin crypto layer.
 * All key operations run client-side via OpenPGP.js.
 * The server never sees private keys.
 */

export async function generateKeyPair(username: string): Promise<{
  privateKey: string;
  publicKey: string;
}> {
  const { privateKey, publicKey } = await openpgp.generateKey({
    type: 'ecc', // ed25519
    curve: 'ed25519', // with cv25519 encryption subkey
    userIDs: [{ name: username, email: `${username}@id.mustersheets.local` }],
    format: 'armored'
  });
  return { privateKey, publicKey };
}

/**
 * Encrypt a private key under two public keys (attendee + creator).
 * Either party can decrypt independently (1-of-2, not threshold).
 * Threshold (2-of-3) upgrade uses Shamir shares — see encryptPrivateKeyBackupThreshold.
 */
export async function encryptPrivateKeyBackup(
  privateKeyArmored: string,
  attendeePublicKeyArmored: string,
  creatorPublicKeyArmored: string
): Promise<string> {
  const encryptedForAttendee = await openpgp.encrypt({
    message: await openpgp.createMessage({ text: privateKeyArmored }),
    encryptionKeys: await openpgp.readKey({ armoredKey: attendeePublicKeyArmored })
  });
  const encryptedForCreator = await openpgp.encrypt({
    message: await openpgp.createMessage({ text: privateKeyArmored }),
    encryptionKeys: await openpgp.readKey({ armoredKey: creatorPublicKeyArmored })
  });
  return JSON.stringify(
    {
      v: 1,
      scheme: '1-of-2-dual-wrap',
      forAttendee: encryptedForAttendee,
      forCreator: encryptedForCreator,
      createdAt: new Date().toISOString()
    },
    null,
    2
  );
}

/**
 * Threshold variant: split the private key into 3 Shamir shares,
 * encrypt each share to a different public key (attendee, creator, third party).
 * Any 2 of 3 shares reconstruct the key. Solo creator cannot open it.
 */
export async function encryptPrivateKeyBackupThreshold(
  privateKeyArmored: string,
  attendeePublicKeyArmored: string,
  creatorPublicKeyArmored: string,
  thirdPartyPublicKeyArmored: string
): Promise<string> {
  const shares = await split(new TextEncoder().encode(privateKeyArmored), 3, 2);
  const keys = [
    attendeePublicKeyArmored,
    creatorPublicKeyArmored,
    thirdPartyPublicKeyArmored
  ];
  const encryptedShares = await Promise.all(
    shares.map(async (share, i) => {
      const msg = await openpgp.createMessage({ binary: share });
      return openpgp.encrypt({
        message: msg,
        encryptionKeys: await openpgp.readKey({ armoredKey: keys[i] })
      });
    })
  );
  return JSON.stringify(
    {
      v: 1,
      scheme: '2-of-3-shamir-wrapped',
      shares: encryptedShares,
      createdAt: new Date().toISOString()
    },
    null,
    2
  );
}

/** Decrypt a 1-of-2 dual-wrapped backup with either private key. */
export async function decryptPrivateKeyBackup(
  backupJson: string,
  privateKeyArmored: string
): Promise<string> {
  const backup = JSON.parse(backupJson);
  const privKey = await openpgp.readPrivateKey({ armoredKey: privateKeyArmored });
  for (const field of ['forAttendee', 'forCreator']) {
    if (!backup[field]) continue;
    try {
      const msg = await openpgp.readMessage({ armoredMessage: backup[field] });
      const { data } = await openpgp.decrypt({ message: msg, decryptionKeys: privKey });
      return data as string;
    } catch {
      // try next field
    }
  }
  throw new Error('Unable to decrypt backup with provided key.');
}

/** Reconstruct a 2-of-3 Shamir-wrapped backup given any 2 decrypted shares. */
export async function reconstructPrivateKeyFromShares(
  share1: Uint8Array,
  share2: Uint8Array
): Promise<string> {
  const reconstructed = await combine([share1, share2]);
  return new TextDecoder().decode(reconstructed);
}