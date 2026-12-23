import { useEffect, useState } from 'react';
import { generateKeyPair, encryptPrivateKeyBackup } from '../id-crypto';

interface EnrollmentCompleteProps {
  finalId: string;
  qrPayload: string;
  username: string;
  creatorPublicKey: string;
  onDone: () => void;
}

export function EnrollmentComplete({ finalId, qrPayload, username, creatorPublicKey, onDone}: EnrollmentCompleteProps) {
  const [privateKeyArmored, setPrivateKeyArmored] = useState('');
  const [publicKeyArmored, setPublicKeyArmored] = useState('');
  const [keyGenError, setKeyGenError] = useState('');
  const [backupOptIn, setBackupOptIn] = useState(false);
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
  };

  const downloadEncryptedBackup = async () => {
    if (!backupOptIn || !creatorPublicKey) return;
    try {
      const encrypted = await encryptPrivateKeyBackup(privateKeyArmored, publicKeyArmored, creatorPublicKey);
      const blob = new Blob([encrypted], { type: 'application/octet-stream' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `id-key-backup-encrypted-${username}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setKeyGenError('Encrypted backup generation failed.');
    }
  };

  // QR code rendering would use a library like qrcode in production;
  // placeholder shows the payload for now.
  const qrDisplay = qrPayload;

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
          Losing this file means losing access to this ID unless recovery is set up.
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
      </div>

      <div className="border-t pt-4 space-y-3">
        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            checked={backupOptIn}
            onChange={(e) => setBackupOptIn(e.target.checked)}
            className="mt-1"
          />
          <span>
            Enable encrypted key backup. Your private key will be encrypted under both
            your key and the sheet creator's key, stored by Muster Sheets, recoverable
            by either party. A compromised creator key could expose this backup.
          </span>
        </label>
        <button
          type="button"
          onClick={downloadEncryptedBackup}
          disabled={generating || !backupOptIn || !privateKeyArmored}
          className="px-4 py-2 border rounded text-sm disabled:opacity-50"
        >
          Download Encrypted Backup
        </button>
      </div>

      <button
        type="button"
        onClick={onDone}
        className="w-full px-4 py-2 bg-blue-600 text-white rounded text-sm"
      >
        Done
      </button>
    </div>
  );
}