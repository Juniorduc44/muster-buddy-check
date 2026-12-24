import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { QRCode } from 'lucide-react';

interface IdCardProps {
  username: string;
  finalId: string;
  qrDataUrl: string | null;
  onCopyId: () => void;
  onDownloadCard: () => void;
  copied: boolean;
}

/**
 * ID Card display component.
 *
 * Styled to match the main app's dark theme:
 * - bg-gray-900 page background
 * - bg-gray-800 / border-gray-700 cards
 * - text-white labels, text-gray-400 secondary text
 * - bg-green-600 hover:bg-green-700 primary buttons
 * - shadcn Button / Badge / Card components
 * - lucide-react icons
 */
export function IdCard({ username, finalId, qrDataUrl, onCopyId, onDownloadCard, copied }: IdCardProps) {
  return (
    <Card className="max-w-md mx-auto bg-gray-800 border-gray-700 shadow-2xl">
      <CardHeader className="border-b border-gray-700 bg-gray-900/50">
        <div className="flex items-center gap-2">
          <QRCode className="h-5 w-5 text-green-400" />
          <CardTitle className="text-lg font-bold text-white">Muster ID Card</CardTitle>
        </div>
        <Badge variant="outline" className="ml-auto text-xs border-gray-600 text-gray-400">
          Verified
        </Badge>
      </CardHeader>
      <CardContent className="p-6 space-y-5">

        {/* Cardholder name */}
        <div className="space-y-1">
          <span className="text-xs text-gray-400 uppercase tracking-wider">Cardholder</span>
          <p className="text-base font-semibold text-white break-words">{username}</p>
        </div>

        {/* Final ID hash */}
        <div className="space-y-1">
          <span className="text-xs text-gray-400 uppercase tracking-wider">ID Hash</span>
          <p className="text-sm font-mono text-white break-all">{finalId}</p>
        </div>

        {/* QR code */}
        <div className="flex flex-col items-center gap-2 border border-gray-700 bg-gray-900/30 rounded-lg p-4">
          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt="ID QR code"
              className="w-32 h-32 block rounded"
              decoding="async"
            />
          ) : (
            <div className="w-32 h-32 rounded bg-gray-700/50 animate-pulse flex items-center justify-center">
              <span className="text-xs text-gray-500">Loading…</span>
            </div>
          )}
          <span className="text-xs text-gray-400">Scan to verify</span>
        </div>

        {/* Actions */}
        <div className="pt-4 border-t border-gray-700 flex gap-3">
          <Button
            type="button"
            onClick={onCopyId}
            disabled={copied}
            className="flex-1 bg-green-600 hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium"
          >
            {copied ? 'Copied!' : 'Copy ID'}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={onDownloadCard}
            className="flex-1 border-gray-600 text-gray-300 hover:bg-gray-700 text-sm font-medium"
          >
            Download Card
          </Button>
        </div>

      </CardContent>
    </Card>
  );
}
