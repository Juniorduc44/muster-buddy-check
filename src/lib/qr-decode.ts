import QrScanner from 'qr-scanner';
import { createWorker } from 'qr-scanner/qr-scanner-worker.min.js';

// ponytail: BarcodeDetector misses dense 64-char receipt QRs on Chrome; worker decodes them reliably.
QrScanner._disableBarcodeDetector = true;

// ponytail: avoid flaky dynamic import("./qr-scanner-worker…") in production bundles (Firefox/Netlify).
QrScanner.createQrEngine = async () => createWorker();

async function loadImage(file: File): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Could not load image'));
      img.src = url;
    });
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function imageToCanvas(img: HTMLImageElement, maxDim = 1600): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  canvas.width = Math.round(img.naturalWidth * scale);
  canvas.height = Math.round(img.naturalHeight * scale);
  const ctx = canvas.getContext('2d', { alpha: false })!;
  ctx.imageSmoothingEnabled = scale < 1;
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/** Decode a receipt QR from an uploaded image; tries raw file, loaded image, and resized canvas. */
export async function decodeQrImage(file: File): Promise<string> {
  const img = await loadImage(file);
  const attempts: Array<File | HTMLImageElement | HTMLCanvasElement> = [file, img, imageToCanvas(img)];

  for (const source of attempts) {
    try {
      const result = await QrScanner.scanImage(source, {
        returnDetailedScanResult: true,
        alsoTryWithoutScanRegion: true,
      });
      if (result.data) return result.data;
    } catch {
      /* try next representation */
    }
  }

  throw new Error(QrScanner.NO_QR_CODE_FOUND);
}