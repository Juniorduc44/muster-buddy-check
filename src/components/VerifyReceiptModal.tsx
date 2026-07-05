import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { QrScannerModal } from '@/components/QrScannerModal';
import { lookupCreatorReceipt, parseReceiptHash, type ReceiptLookup } from '@/lib/verify-receipt';
import { Camera, CheckCircle, ShieldCheck, XCircle } from 'lucide-react';

interface VerifyReceiptModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type VerifyResult =
  | { status: 'match'; record: ReceiptLookup }
  | { status: 'nomatch' | 'invalid'; message: string };

const formatCheckedIn = (timestamp: string) => {
  const date = new Date(timestamp);
  return {
    date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    time: date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }),
  };
};

export const VerifyReceiptModal = ({ open, onOpenChange }: VerifyReceiptModalProps) => {
  const [scannerOpen, setScannerOpen] = useState(false);
  const [manualHash, setManualHash] = useState('');
  const [verifyResult, setVerifyResult] = useState<VerifyResult | null>(null);
  const [verifying, setVerifying] = useState(false);

  const reset = () => {
    setManualHash('');
    setVerifyResult(null);
    setVerifying(false);
    setScannerOpen(false);
  };

  const handleOpenChange = (next: boolean) => {
    if (!next) reset();
    onOpenChange(next);
  };

  const verifyReceipt = async (raw: string, decodedFromQr = false) => {
    const hash = parseReceiptHash(raw);
    if (!hash) {
      setVerifyResult({
        status: 'invalid',
        message: decodedFromQr
          ? 'QR decoded successfully, but it is not a MusterSheets receipt code.'
          : 'That code is not a valid receipt format.',
      });
      return;
    }

    setVerifying(true);
    setVerifyResult(null);

    try {
      const record = await lookupCreatorReceipt(hash);
      setVerifyResult(
        record
          ? { status: 'match', record }
          : {
              status: 'nomatch',
              message:
                'Receipt decoded successfully, but it does not match any attendance on your sheets.',
            }
      );
    } catch {
      setVerifyResult({
        status: 'nomatch',
        message: 'Could not look up that receipt. Try again in a moment.',
      });
    } finally {
      setVerifying(false);
    }
  };

  const handleDecode = (text: string) => {
    setScannerOpen(false);
    setManualHash(text.trim());
    void verifyReceipt(text, true);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="bg-gray-800 border-gray-700 text-white sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center text-white">
              <ShieldCheck className="h-5 w-5 mr-2 text-green-400" />
              Verify a Receipt
            </DialogTitle>
            <DialogDescription className="text-gray-400">
              Scan or paste any attendee receipt from your sheets. Only receipts you created
              as the sheet owner can match.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col sm:flex-row gap-2">
            <Button
              type="button"
              onClick={() => setScannerOpen(true)}
              className="bg-green-600 hover:bg-green-700 shrink-0"
            >
              <Camera className="h-4 w-4 mr-2" />
              Scan QR
            </Button>
            <Input
              type="text"
              placeholder="…or paste a receipt code"
              value={manualHash}
              onChange={(e) => setManualHash(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && manualHash.trim()) void verifyReceipt(manualHash);
              }}
              className="flex-1 bg-gray-700 border-gray-600 text-white font-mono text-sm"
            />
            <Button
              type="button"
              variant="outline"
              disabled={!manualHash.trim() || verifying}
              onClick={() => void verifyReceipt(manualHash)}
              className="border-gray-600 text-gray-300 hover:bg-gray-700 shrink-0"
            >
              {verifying ? 'Checking…' : 'Verify'}
            </Button>
          </div>

          {verifyResult && (
            <div className="mt-2">
              {verifyResult.status === 'match' ? (
                <div className="rounded-lg border border-green-800 bg-green-900/20 p-4">
                  <div className="flex items-center mb-2">
                    <CheckCircle className="h-5 w-5 text-green-400 mr-2" />
                    <h3 className="text-green-400 font-semibold">Valid receipt</h3>
                  </div>
                  <p className="text-white font-medium">
                    {verifyResult.record.first_name} {verifyResult.record.last_name}
                  </p>
                  <p className="text-sm text-gray-300">
                    Sheet: {verifyResult.record.mustersheets?.name ?? 'Unknown sheet'}
                  </p>
                  <p className="text-sm text-gray-300">
                    Checked in {formatCheckedIn(verifyResult.record.timestamp).date} at{' '}
                    {formatCheckedIn(verifyResult.record.timestamp).time}
                  </p>
                </div>
              ) : (
                <div className="rounded-lg border border-red-800 bg-red-900/20 p-4">
                  <div className="flex items-center">
                    <XCircle className="h-5 w-5 text-red-400 mr-2" />
                    <span className="text-red-300">{verifyResult.message}</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <QrScannerModal
        open={scannerOpen}
        onOpenChange={setScannerOpen}
        onDecode={handleDecode}
      />
    </>
  );
};