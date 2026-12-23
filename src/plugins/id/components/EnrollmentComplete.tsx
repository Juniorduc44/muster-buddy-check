import { useEffect, useState } from 'react';
import { generateKeyPair, encryptPrivateKeyBackupThreshold } from '../id-crypto';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertTriangle, Key, ShieldCheck, Download, Lock } from 'lucide-react';

interface EnrollmentCompleteProps {
  finalId: string;
  qrPayload: string;
  username: string;
  hashOne: string;
  creatorPublicKey: string;
  platformPublicKey: string;
  onDone: () => void;
}

export function EnrollmentComplete({ finalId, qrPayload, username, hashOne, creatorPublicKey, platformPublicKey, onDone }: EnrollmentCompleteProps) {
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

  const qrDisplay = qrPayload;

  const isConfigured = Boolean(creatorPublicKey && platformPublicKey);

  return (
    <div className="min-h-screen bg-gray-900 py-10 px-4">
      <Card className="max-w-md mx-auto bg-gray-800 border-gray-700 shadow-lg">
        <CardHeader className="border-b border-gray-700">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-green-400" />
            <CardTitle className="text-lg font-bold text-white">Your ID is Ready</CardTitle>
          </div>
          <p className="text-sm text-gray-400 mt-2">
            Download your keys now. They are generated in your browser and never sent to the server.
          </p>
        </CardHeader>
        <CardContent className="p-6 space-y-5">

          {/* QR code display */}
          <div className="rounded-lg border border-gray-700 bg-gray-900/50 p-4 text-center space-y-2">
            <p className="text-xs text-gray-400 uppercase tracking-wider">ID QR Code</p>
            <p className="text-xs font-mono text-white break-all">{qrDisplay}</p>
          </div>

          {/* Final ID hash */}
          <div className="space-y-1">
            <Label className="text-white text-sm font-medium">Final ID Hash</Label>
            <p className="text-xs font-mono text-gray-300 break-all">{finalId}</p>
          </div>

          {/* Private key */}
          <div className="border-t border-gray-700 pt-4 space-y-3">
            <div className="flex items-center gap-2">
              <Key className="h-4 w-4 text-green-400" />
              <Label className="text-white text-sm font-medium">Your Private Key</Label>
            </div>
            <p className="text-xs text-gray-400">
              Generated in your browser. Download it now — it is never sent to the server. Losing
              this file means losing access to this ID unless encrypted recovery is set up.
            </p>
            {generating && <p className="text-xs text-gray-500">Generating keypair...</p>}
            {keyGenError && (
              <Alert variant="destructive" className="border-destructive/30 bg-red-900/10">
                <AlertDescription className="text-red-400">{keyGenError}</AlertDescription>
              </Alert>
            )}
            <div className="flex gap-3 flex-col sm:flex-row">
              <button
                type="button"
                onClick={downloadPrivateKey}
                disabled={generating || !privateKeyArmored}
                className="w-full sm:w-auto h-10 px-4 bg-green-600 hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-md text-sm font-medium transition-colors"
              >
                <Download className="h-4 w-4 mr-2" /> Download Private Key
              </button>
              <button
                type="button"
                onClick={downloadPublicKey}
                disabled={generating || !publicKeyArmored}
                className="w-full sm:w-auto h-10 px-4 border border-gray-600 hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed text-gray-300 rounded-md text-sm font-medium transition-colors"
              >
                <Lock className="h-4 w-4 mr-2" /> Download Public Key
              </button>
            </div>
            <div className="flex items-start gap-2 text-sm mt-3">
              <Checkbox
                checked={privateKeyDownloaded}
                onChange={(e) => setPrivateKeyDownloaded(e.target.checked)}
                disabled={generating || !privateKeyArmored}
              />
              <span className="text-gray-300 leading-relaxed">
                I have downloaded my private key. Losing it means losing access to this ID unless
                encrypted recovery is set up.
              </span>
            </div>
          </div>

          {/* Encrypted key backup */}
          <div className="border-t border-gray-700 pt-4 space-y-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-400" />
              <Label className="text-white text-sm font-medium">Encrypted Key Backup (Optional)</Label>
            </div>
            <p className="text-xs text-gray-400">
              When saved, your private key is split into 3 shares and wrapped under 3 public keys:
              yours, the sheet creator's, and the Muster Sheets platform's. Any 2 of the 3 can
              recover it. The encrypted backup is stored by Muster Sheets on Supabase and can only
              be opened with 2 of the 3 keys.
            </p>
            {!isConfigured && (
              <Alert variant="destructive" className="border-destructive/30 bg-red-900/10">
                <AlertDescription className="text-xs text-red-400">
                  Configuration missing: set VITE_ID_CREATOR_PUBLIC_KEY and
                  VITE_ID_PLATFORM_PUBLIC_KEY (armored OpenPGP public keys) to enable creator +
                  platform encrypted backups.
                </AlertDescription>
              </Alert>
            )}
            <div className="flex items-start gap-2 text-sm">
              <Checkbox
                checked={backupOptIn}
                onChange={(e) => setBackupOptIn(e.target.checked)}
                disabled={generating || !privateKeyArmored || !isConfigured}
              />
              <span className="text-gray-300 leading-relaxed">
                Save an encrypted recovery backup protected by 3 keys (yours + creator + platform).
                The creator and Muster Sheets platform each hold a key; you hold the third. Any 2
                recover the backup.
              </span>
            </div>
            {backupOptIn && (
              <>
                {backupError && (
                  <Alert variant="destructive" className="border-destructive/30 bg-red-900/10">
                    <AlertDescription className="text-red-400">{backupError}</AlertDescription>
                  </Alert>
                )}
                {encryptedBackup && !backupError && (
                  <div className="flex gap-3 flex-col sm:flex-row">
                    <button
                      type="button"
                      onClick={downloadEncryptedBackup}
                      disabled={saving}
                      className="w-full sm:w-auto h-10 px-4 border border-gray-600 hover:bg-gray-700 disabled:opacity-50 text-gray-300 rounded-md text-sm font-medium transition-colors"
                    >
                      Download Encrypted Backup
                    </button>
                    {saving && <span className="text-xs text-gray-400 self-center">Saving to Muster Sheets…</span>}
                  </div>
                )}
                {!encryptedBackup && !backupError && (
                  <button
                    type="button"
                    onClick={generateEncryptedBackup}
                    disabled={saving || !isConfigured}
                    className="w-full sm:w-auto h-10 px-4 bg-green-600 hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-md text-sm font-medium transition-colors"
                  >
                    Generate & Save Encrypted Backup
                  </button>
                )}
              </>
            )}
          </div>

          <div className="pt-4 border-t border-gray-700 flex justify-end">
            <Button
              type="button"
              onClick={onDone}
              disabled={generating || !privateKeyArmored || !privateKeyDownloaded}
              className="bg-green-600 hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Done
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
