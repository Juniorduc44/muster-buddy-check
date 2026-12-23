import { useEffect, useState } from 'react';

interface IdCompletionScreenProps {
  finalId: string;
  qrPayload: string;
  username: string;
  onEnrollAnother: () => void;
}

export function IdCompletionScreen({ finalId, qrPayload, username, onEnrollAnother}: IdCompletionScreenProps) {
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    // Lazy-load QR rendering so the bundle stays light until needed
    import('qrcode').then((QR) => {
      QR.toDataURL(qrPayload, { width: 256, margin: 2 })
        .then(setQrDataUrl)
        .catch(() => setQrDataUrl(''));
    });
  }, [qrPayload]);

  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(finalId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const downloadIdCard = () => {
    const card = JSON.stringify(
      { username, finalId, issuedAt: new Date().toISOString(), type: 'muster-id-v1' },
      null,
      2
    );
    const blob = new Blob([card], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `muster-id-${username}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-md mx-auto p-6 space-y-6 text-center">
      <h2 className="text-xl font-semibold">Your ID is Ready</h2>
      <p className="text-sm text-gray-500">
        This is your unique identifier. Only the hash is stored — your personal details are not.
      </p>

      {qrDataUrl ? (
        <img src={qrDataUrl} alt="ID QR code" className="mx-auto border rounded" />
      ) : (
        <div className="h-64 w-64 mx-auto border rounded bg-gray-100 animate-pulse" />
      )}

      <div className="break-all text-xs font-mono bg-gray-50 p-3 rounded">{finalId}</div>

      <div className="flex flex-col gap-3">
        <button
          type="button"
          onClick={copyId}
          className="px-4 py-2 border rounded text-sm"
        >
          {copied ? 'Copied!' : 'Copy ID Hash'}
        </button>
        <button
          type="button"
          onClick={downloadIdCard}
          className="px-4 py-2 border rounded text-sm"
        >
          Download ID Card File
        </button>
        <button
          type="button"
          onClick={onEnrollAnother}
          className="px-4 py-2 bg-blue-600 text-white rounded text-sm"
        >
          Enroll Another ID
        </button>
      </div>
    </div>
  );
}