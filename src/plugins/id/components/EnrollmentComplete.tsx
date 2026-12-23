import { useEffect, useState } from 'react';
import { generateKeyPair, encryptPrivateKeyBackupThreshold } from '../id-crypto';
import { supabase } from '@/integrations/supabase/client';

interface EnrollmentCompleteProps {
  finalId: string;
  qrPayload: string;
  username: string;
  hashOne: string;
  creatorPublicKey: string;
  platformPublicKey: string;
  onDone: () => void;
}

export function EnrollmentComplete({ finalId, qrPayload, username, hashOne, creatorPublicKey, platformPublicKey, onDone}: EnrollmentCompleteProps) {
  const [privateKeyArmored, setPrivateKeyArmored] = useState('');
  const [publicKeyArmored, setPublicKeyArmored] = useState('');
  const [keyGenError, setKeyGenError] = useState('');
  const [privateKeyDownloaded, setPrivateKeyDownloaded] = useState(false);
  const [backupOptIn, setBackupOptIn] = useState(false);
  const [encryptedBackup, setEncryptedBackup] = useState<string | null>(null);
  const [backupError, setBackupError] = useState('');
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { privateKey, publicKey } = await generateKeyPair(username);
        if (cancelled) return;
        setPrivateKeyArmored(privateKey);
        setPublicKeyArmored(publicKey);
      } catch (err) {
        if (!cancelled) setKeyGenError('Key generation failed. Refresh and try again.');
      } finally {
        if (!cancelled) setGenerating(false);
      }
    })();
    return () => { cancelled = true; };
  }, [username]);

  const downloadPrivateKey = () => {
    const blob = new Blob([privateKeyArmored], { type: 'application/pgp-keys' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `id-private-key-${username}.asc`;
    a.click();
    URL.revokeObjectURL(url);
    setPrivateKeyDownloaded(true);
  };

  const downloadPublicKey = () => {
    const blob = new Blob([publicKeyArmored], { type: 'application/pgp-keys' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `id-public-key-${username}.asc`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const generateEncryptedBackup = async () => {
    if (!backupOptIn || !privateKeyArmored || !publicKeyArmored) return;
    setBackupError('');
    setSaving(true);
    try {
      const encrypted = await encryptPrivateKeyBackupThreshold(
        privateKeyArmored,
        publicKeyArmored,
        creatorPublicKey,
        platformPublicKey
      );
      setEncryptedBackup(encrypted);

      const sheetId = localStorage.getItem('guest_sheet_id') || undefined;
      if (sheetId) {
        const { error } = await supabase
          .from('id_users')
          .insert({
            sheet_id: sheetId,
            username,
            final_id_hash: finalId,
            hash_one: hashOne,
            public_key: publicKeyArmored,
            encrypted_key_backup: encrypted,
          });
        if (error) throw error;
      }
    } catch (err) {
      setBackupError(`Encrypted backup failed: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setSaving(false);
    }
  };

  const downloadEncryptedBackup = () => {
    if (!encryptedBackup) return;
    const blob = new Blob([encryptedBackup], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `id-key-backup-encrypted-${username}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // QR code rendering would use a library like qrcode in production;
  // placeholder shows the payload for now.
  const qrDisplay = qrPayload;

  const isConfigured = Boolean(creatorPublicKey && platformPublicKey);

  return (
    <div className="max-w-md mx-auto p-6 space-y-4">
      <h2 className="text-xl font-semibold">Your ID is Ready</h2>

      <div className="border rounded p-4 bg-gray-50 text-center">
        <p className="text-xs text-gray-500 mb-2">ID QR Code</p>
        <p className="text-xs font-mono break-all">{qrDisplay}</p>
      </div>

      <div>
        <p className="text-sm font-medium">Final ID Hash</p>
        <p className="text-xs font-mono break-all">{finalId}</p>
      </div>

      <div className="border-t pt-4 space-y-3">
        <p className="text-sm font-medium">Your Private Key</p>
        <p className="text-xs text-gray-500">
          Generated in your browser. Download it now — it is never sent to the server.
          Losing this file means losing access to this ID unless encrypted recovery is set up.
        </p>
        {generating && <p className="text-sm text-gray-500">Generating keypair...</p>}
        {keyGenError && <p className="text-sm text-red-600">{keyGenError}</p>}
        <button
          type="button"
          onClick={downloadPrivateKey}
          disabled={generating || !privateKeyArmored}
          className="px-4 py-2 border rounded text-sm disabled:opacity-50"
        >
          Download Private Key
        </button>
        <button
          type="button"
          onClick={downloadPublicKey}
          disabled={generating || !publicKeyArmored}
          className="px-4 py-2 border rounded text-sm disabled:opacity-50"
        >
          Download Public Key
        </button>
        <label className="flex items-start gap-2 text-sm mt-3">
          <input
            type="checkbox"
            checked={privateKeyDownloaded}
            onChange={(e) => setPrivateKeyDownloaded(e.target.checked)}
            className="mt-1"
            disabled={generating || !privateKeyArmored}
          />
          <span>
            I have downloaded my private key. Losing it means losing access to this ID
            unless encrypted recovery is set up.
          </span>
        </label>
      </div>

      <div className="border-t pt-4 space-y-3">
        <p className="text-sm font-medium">Encrypted Key Backup (Optional)</p>
        <p className="text-xs text-gray-600">
          When saved, your private key is split into 3 shares and wrapped under 3 public keys:
          yours, the sheet creator's, and the Muster Sheets platform's. Any 2 of the 3 can
          recover it. The encrypted backup is stored by Muster Sheets on Supabase and can only
          be opened with 2 of the 3 keys.
        </p>
        {!isConfigured && (
          <p className="text-xs text-red-600">
            Configuration missing: set VITE_ID_CREATOR_PUBLIC_KEY and VITE_ID_PLATFORM_PUBLIC_KEY
            (armored OpenPGP public keys) to enable creator + platform encrypted backups.
          </p>
        )}
        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            checked={backupOptIn}
            onChange={(e) => setBackupOptIn(e.target.checked)}
            disabled={generating || !privateKeyArmored || !isConfigured}
            className="mt-1"
          />
          <span>
            Save an encrypted recovery backup protected by 3 keys (yours + creator + platform).
            The creator and Muster Sheets platform each hold a key; you hold the third. Any 2
            recover the backup.
          </span>
        </label>
        {backupOptIn && (
          <>
            {backupError && <p className="text-sm text-red-600">{backupError}</p>}
            {encryptedBackup && !backupError && (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={downloadEncryptedBackup}
                  disabled={saving}
                  className="px-4 py-2 border rounded text-sm disabled:opacity-50"
                >
                  Download Encrypted Backup
                </button>
                {saving && <span className="text-xs text-gray-500">Saving to Muster Sheets...</span>}
              </div>
            )}
            {!encryptedBackup && !backupError && (
              <button
                type="button"
                onClick={generateEncryptedBackup}
                disabled={saving || !isConfigured}
                className="px-4 py-2 border rounded text-sm disabled:opacity-50"
              >
                Generate & Save Encrypted Backup
              </button>
            )}
          </>
        )}
      </div>

      <button
        type="button"
        onClick={onDone}
        disabled={generating || !privateKeyArmored || !privateKeyDownloaded}
        className="w-full px-4 py-2 rounded text-sm disabled:opacity-50 disabled:cursor-not-allowed bg-blue-600 text-white"
      >
        Done
      </button>
    </div>
  );
}
