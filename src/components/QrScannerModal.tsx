import React, { useEffect, useRef, useState } from 'react';
import QrScanner from 'qr-scanner';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Camera, Upload, AlertCircle } from 'lucide-react';

interface QrScannerModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called with the decoded QR text (the raw receipt hash). */
  onDecode: (text: string) => void;
}

/**
 * DEBUG BUILD of the camera/photo QR reader.
 *
 * Because this is tested on a phone (where the browser console is invisible),
 * every step is mirrored to an on-screen log panel so we can see exactly where
 * camera start-up stalls. Decoding still runs entirely on-device via
 * nimiq/qr-scanner (MIT) — no network, no third party.
 *
 * Once scanning is confirmed working, the on-screen log and verbose
 * instrumentation should be trimmed back to a quiet production version.
 */
export const QrScannerModal = ({ open, onOpenChange, onDecode }: QrScannerModalProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [decoding, setDecoding] = useState(false);
  const [cameraEnabled, setCameraEnabled] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);

  // Append a timestamped line to the on-screen log (and the real console).
  const log = (msg: string) => {
    const d = new Date();
    const ts =
      `${String(d.getMinutes()).padStart(2, '0')}:` +
      `${String(d.getSeconds()).padStart(2, '0')}.` +
      `${String(d.getMilliseconds()).padStart(3, '0')}`;
    const line = `[${ts}] ${msg}`;
    console.log('[QrScannerModal]', line);
    setLogs((prev) => [...prev.slice(-40), line]);
  };

  useEffect(() => {
    if (!open || !cameraEnabled) return;

    let cancelled = false;
    let scanner: QrScanner | null = null;
    let startTimeout: ReturnType<typeof setTimeout> | undefined;

    setLogs([]);

    const hit = (text: string) => {
      if (cancelled) return;
      cancelled = true;
      log(`DECODED ✓ "${text.slice(0, 24)}${text.length > 24 ? '…' : ''}"`);
      onDecode(text);
    };

    const start = async () => {
      setError(null);
      setScanning(false);

      // Environment snapshot — reveals insecure-origin / unsupported cases fast.
      try {
        log(`open. secureContext=${window.isSecureContext} proto=${window.location.protocol}`);
        log(`mediaDevices=${!!navigator.mediaDevices} getUserMedia=${!!navigator.mediaDevices?.getUserMedia}`);
        log(`BarcodeDetector in window=${'BarcodeDetector' in window}`);
        log(`UA=${navigator.userAgent.slice(0, 60)}`);
      } catch (e) {
        log(`env snapshot error: ${String(e)}`);
      }

      // The <video> lives inside the Radix Dialog portal — wait for it to mount.
      let video = videoRef.current;
      let waited = 0;
      while (!video && waited < 30) {
        await new Promise((r) => requestAnimationFrame(r));
        if (cancelled) return;
        video = videoRef.current;
        waited++;
      }
      log(video ? `video ref ready after ${waited} frame(s)` : 'video ref NEVER appeared');
      if (!video) {
        setError('Could not initialise the camera preview. Use “Upload / take photo” instead.');
        return;
      }

      // Watchdog: insecure-origin / never-answered-permission hangs never settle.
      startTimeout = setTimeout(() => {
        if (cancelled) return;
        log('WATCHDOG: start() did not settle within 12s');
        setError(
          'The camera did not start. This usually means the page is not on HTTPS ' +
            '(a http:// LAN address like 192.168.x.x blocks the camera), or permission ' +
            'was not granted. You can still use “Upload / take photo”.'
        );
      }, 12000);

      try {
        log('constructing QrScanner…');
        scanner = new QrScanner(video, (result) => hit(result.data), {
          preferredCamera: 'environment',
          highlightScanRegion: true,
          highlightCodeOutline: true,
          maxScansPerSecond: 5,
          returnDetailedScanResult: true,
          onDecodeError: () => {
            /* per-frame "no QR" is normal — ignore */
          },
        });

        log('calling scanner.start()…');
        await scanner.start();
        clearTimeout(startTimeout);
        log('scanner.start() resolved ✓');
        if (cancelled) {
          scanner.destroy();
          scanner = null;
          return;
        }
        setScanning(true);
      } catch (err) {
        clearTimeout(startTimeout);
        const e = err as { name?: string; message?: string };
        log(`start() THREW: name=${e?.name} message=${e?.message}`);
        if (cancelled) return;
        setScanning(false);
        setError(
          e?.name === 'NotAllowedError'
            ? 'Camera permission was blocked. Allow camera access for this site, or use “Upload / take photo”.'
            : e?.name === 'NotFoundError'
            ? 'No camera was found on this device. Use “Upload / take photo” instead.'
            : `Camera unavailable (${e?.name || 'error'}). Use “Upload / take photo” instead.`
        );
      }
    };

    start();

    return () => {
      cancelled = true;
      clearTimeout(startTimeout);
      scanner?.destroy();
      scanner = null;
      setScanning(false);
      setError(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, cameraEnabled]);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) setCameraEnabled(false);
    onOpenChange(nextOpen);
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    setDecoding(true);
    log(`upload: ${file.name} (${Math.round(file.size / 1024)} KB, ${file.type})`);

    try {
      const result = await QrScanner.scanImage(file, {
        returnDetailedScanResult: true,
        alsoTryWithoutScanRegion: true,
      });
      log('upload decoded ✓');
      onDecode(result.data);
    } catch (err) {
      log(`upload: no QR found (${String((err as Error)?.message || err)})`);
      setError(
        'No QR code found in that image. Make sure the QR fills most of the frame and is in focus, then try again.'
      );
    } finally {
      setDecoding(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="bg-gray-800 border-gray-700 text-white sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center text-white">
            <Camera className="h-5 w-5 mr-2 text-green-400" />
            Scan a receipt QR
          </DialogTitle>
          <DialogDescription className="text-gray-400">
            Upload an image of the receipt QR, or use this device's camera.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {cameraEnabled && (
            <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-black">
              <video
                ref={videoRef}
                className="h-full w-full object-cover"
                muted
                playsInline
                autoPlay
              />
              {!scanning && !error && (
                <div className="absolute inset-0 flex items-center justify-center text-sm text-gray-400">
                  Starting camera…
                </div>
              )}
            </div>
          )}

          {error && (
            <div className="flex items-start space-x-2 rounded-lg border border-yellow-800 bg-yellow-900/20 p-3 text-sm text-yellow-300">
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFile}
          />
          <Button
            type="button"
            variant="outline"
            disabled={decoding}
            onClick={() => fileInputRef.current?.click()}
            className="w-full border-gray-600 text-gray-300 hover:bg-gray-700"
          >
            <Upload className="h-4 w-4 mr-2" />
            {decoding ? 'Reading image…' : 'Upload receipt image'}
          </Button>

          {!cameraEnabled && (
            <Button
              type="button"
              onClick={() => {
                setError(null);
                setCameraEnabled(true);
              }}
              className="w-full bg-green-600 hover:bg-green-700"
            >
              <Camera className="h-4 w-4 mr-2" />
              Use camera
            </Button>
          )}

          {/* On-screen debug log — visible on the phone where the console isn't. */}
          {cameraEnabled && <div className="rounded-lg border border-gray-700 bg-black/60 p-2">
            <div className="mb-1 flex items-center justify-between">
              <span className="text-xs font-semibold text-gray-400">Debug log</span>
              <button
                type="button"
                onClick={() => setLogs([])}
                className="text-xs text-gray-500 underline"
              >
                clear
              </button>
            </div>
            <pre className="max-h-40 overflow-auto whitespace-pre-wrap break-all text-[10px] leading-tight text-green-300">
              {logs.length ? logs.join('\n') : '(waiting…)'}
            </pre>
          </div>}
        </div>
      </DialogContent>
    </Dialog>
  );
};
