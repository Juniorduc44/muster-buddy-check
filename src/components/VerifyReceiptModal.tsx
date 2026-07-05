import React, { useEffect, useState } from 'react';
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
import { useAuth } from '@/contexts/AuthContext';
import {
  fetchCreatorReceiptIndex,
  lookupInReceiptIndex,
  parseReceiptHash,
  type ReceiptLookup,
} from '@/lib/verify-receipt';
import { appLog, downloadAppLogs } from '@/lib/app-log';
import { formatAttendeeName } from '@/lib/attendee-display';
import { Camera, CheckCircle, Download, ShieldCheck, XCircle } from 'lucide-react';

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
  const { user } = useAuth();
  const [scannerOpen, setScannerOpen] = useState(false);
  const [manualHash, setManualHash] = useState('');
  const [verifyResult, setVerifyResult] = useState<VerifyResult | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [receiptIndex, setReceiptIndex] = useState<Map<string, ReceiptLookup> | null>(null);
  const [indexLoading, setIndexLoading] = useState(false);
  const [indexError, setIndexError] = useState<string | null>(null);

  const loadIndex = async () => {
    if (!user) return;
    setIndexLoading(true);
    setIndexError(null);
    appLog('info', 'verify', 'Verify modal opened');
    try {
      setReceiptIndex(await fetchCreatorReceiptIndex(user.id));
    } catch (err) {
      setReceiptIndex(null);
      setIndexError('Could not load your attendance records. Try again.');
      appLog('error', 'verify', 'Receipt index load failed in modal', err);
    } finally {
      setIndexLoading(false);
    }
  };

  useEffect(() => {
    if (open && user) void loadIndex();
  }, [open, user?.id]);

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

  const verifyReceipt = (raw: string, decodedFromQr = false) => {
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

    if (!receiptIndex) {
      setVerifyResult({
        status: 'nomatch',
        message: indexError ?? 'Still loading your sheets. Wait a moment and try again.',
      });
      return;
    }

    setVerifying(true);
    setVerifyResult(null);

    const record = lookupInReceiptIndex(receiptIndex, hash);
    appLog('info', 'verify', record ? 'Receipt matched' : 'Receipt not in index', {
      hashPrefix: hash.slice(0, 8),
      indexSize: receiptIndex.size,
    });
    setVerifyResult(
      record
        ? { status: 'match', record }
        : {
            status: 'nomatch',
            message:
              'Receipt decoded successfully, but it does not match any attendance on your sheets.',
          }
    );
    setVerifying(false);
  };

  const handleDecode = (text: string) => {
    setScannerOpen(false);
    setManualHash(text.trim());
    verifyReceipt(text, true);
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

          {indexLoading && (
            <p className="text-sm text-gray-400">Loading your attendance records…</p>
          )}
          {indexError && (
            <div className="rounded-lg border border-yellow-800 bg-yellow-900/20 p-3 text-sm text-yellow-300 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span>{indexError}</span>
                <Button type="button" size="sm" variant="outline" onClick={() => void loadIndex()}>
                  Retry
                </Button>
              </div>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="text-yellow-200/80 hover:text-yellow-100 px-0 h-auto"
                onClick={downloadAppLogs}
              >
                <Download className="h-3 w-3 mr-1" />
                Download debug log
              </Button>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-2">
            <Button
              type="button"
              onClick={() => setScannerOpen(true)}
              disabled={indexLoading || !!indexError}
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
                if (e.key === 'Enter' && manualHash.trim()) verifyReceipt(manualHash);
              }}
              disabled={indexLoading || !!indexError}
              className="flex-1 bg-gray-700 border-gray-600 text-white font-mono text-sm"
            />
            <Button
              type="button"
              variant="outline"
              disabled={!manualHash.trim() || verifying || indexLoading || !!indexError}
              onClick={() => verifyReceipt(manualHash)}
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
                    {formatAttendeeName(verifyResult.record.first_name, verifyResult.record.last_name)}
                  </p>
                  <p className="text-sm text-gray-300">
                    Sheet: {verifyResult.record.mustersheets?.title ?? 'Unknown sheet'}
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