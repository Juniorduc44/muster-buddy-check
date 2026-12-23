import { useEffect, useRef, useState } from 'react';
import { generateKeyPair } from '../id-crypto';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Plus, Upload, Key, Download, AlertTriangle } from 'lucide-react';

interface CreatorKeyPickerProps {
  /** Scope the stored key to a sheet (guest_sheet_id), or fall back to a global key. */
  sheetId: string | undefined;
  /** Creator key already resolved by the parent (from localStorage or env). */
  initialKey: string;
  /** Called with the resolved armored creator public key on explicit user action. */
  onKeyResolved: (publicKey: string) => void;
  disabled?: boolean;
}

export function CreatorKeyPicker({ sheetId, initialKey, onKeyResolved, disabled }: CreatorKeyPickerProps) {
  const [mode, setMode] = useState<'idle' | 'generating' | 'uploading'>('idle');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [key, setKey] = useState(initialKey);

  const fileInput = useRef<HTMLInputElement>(null);

  const storageKey = sheetId
    ? `id_creator_public_key_${sheetId}`
    : 'id_creator_public_key';

  // Sync display state to the initial (resolved) key when it changes.
  useEffect(() => {
    setKey(initialKey);
  }, [initialKey]);

  const handleGenerate = async () => {
    if (disabled) return;
    setMode('generating');
    setError('');
    try {
      const { privateKey, publicKey } = await generateKeyPair('creator');

      // Hand the creator their private key to keep offline.
      const blob = new Blob([privateKey], { type: 'application/pgp-keys' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `muster-creator-private-key-${Date.now()}.asc`;
      a.click();
      URL.revokeObjectURL(url);

      localStorage.setItem(storageKey, publicKey);
      setKey(publicKey);
      onKeyResolved(publicKey);
      setMode('idle');
    } catch {
      setError('Failed to generate creator key. Try again.');
      setMode('idle');
    }
  };

  const handleUpload = async () => {
    if (!uploadFile) return;
    setMode('uploading');
    setError('');
    try {
      const text = await uploadFile.text();
      // Validate it parses as an armored OpenPGP public key.
      const { readKey } = await import('openpgp');
      await readKey({ armoredKey: text });

      localStorage.setItem(storageKey, text);
      setKey(text);
      onKeyResolved(text);
      setUploadFile(null);
      setMode('idle');
    } catch {
      setError(
        'Invalid public key file. Please upload an armored OpenPGP public key (.asc / .pgp).'
      );
      setMode('idle');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadFile(e.target.files?.[0] || null);
  };

  const handleChangeKey = () => {
    localStorage.removeItem(storageKey);
    setKey('');
    onKeyResolved('');
  };

  const hasKey = Boolean(key);

  return (
    <Card className="bg-gray-800 border-gray-700 shadow-lg">
      <CardHeader className="border-b border-gray-700">
        <CardTitle className="text-lg font-bold text-white flex items-center gap-2">
          <Key className="h-5 w-5 text-green-400" /> Creator Key
        </CardTitle>
        <p className="text-sm text-gray-400 mt-2">
          The creator key protects this sheet&rsquo;s encrypted ID backups. The platform key is
          already configured; you just need to supply (or generate) the creator&rsquo;s key.
        </p>
      </CardHeader>
      <CardContent className="p-6 space-y-4">
        {hasKey ? (
          <>
            <div className="flex items-center gap-2 text-sm">
              <div className="w-2 h-2 rounded-full bg-green-500" />
              <span className="text-green-400 font-medium">Creator key loaded</span>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={handleChangeKey}
              className="text-xs border-gray-600 hover:bg-gray-700"
            >
              Change key
            </Button>
          </>
        ) : (
          <>
            <p className="text-xs text-gray-400">
              No creator key is loaded. Encrypted ID backups require one. Generate a new key pair
              (we download the private key for you to keep) or upload an existing public key.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Button
                type="button"
                onClick={handleGenerate}
                disabled={mode === 'generating' || disabled}
                className="bg-green-600 hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {mode === 'generating' ? 'Generating…' : (
                  <>
                    <Plus className="h-4 w-4 mr-2" /> Generate New Key
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => fileInput.current?.click()}
                disabled={mode === 'uploading' || disabled}
                className="border-gray-600 text-gray-300 hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Upload className="h-4 w-4 mr-2" /> Upload Key
              </Button>
              <input
                id="creator-key-upload"
                type="file"
                accept=".asc,.pgp,.txt"
                ref={fileInput}
                className="hidden"
                onChange={handleFileChange}
              />
            </div>
          </>
        )}
        {error && (
          <Alert variant="destructive" className="border-destructive/30 bg-red-900/10">
            <AlertDescription className="text-red-400 text-xs">{error}</AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}
