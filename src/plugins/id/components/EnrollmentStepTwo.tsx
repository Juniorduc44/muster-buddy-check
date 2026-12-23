import { useState } from 'react';
import { deriveFinalId, encodeQrPayload } from '../id-hash';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertTriangle, User } from 'lucide-react';

interface EnrollmentStepTwoProps {
  hashOne: string;
  sessionHash: string;
  username: string;
  onComplete: (finalId: string, qrPayload: string) => void;
  onBack: () => void;
}

export function EnrollmentStepTwo({ hashOne, sessionHash, username, onComplete, onBack }: EnrollmentStepTwoProps) {
  const [birthday, setBirthday] = useState('');
  const [error, setError] = useState('');
  const [generating, setGenerating] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!birthday) {
      setError('Exact birthday is required.');
      return;
    }

    const datePattern = /^\d{4}-\d{2}-\d{2}$/;
    if (!datePattern.test(birthday)) {
      setError('Enter birthday as YYYY-MM-DD.');
      return;
    }

    const parsed = new Date(birthday);
    if (isNaN(parsed.getTime())) {
      setError('Enter a valid date.');
      return;
    }

    setGenerating(true);
    try {
      const finalId = await deriveFinalId(hashOne, birthday, sessionHash);
      const qrPayload = encodeQrPayload(finalId, username);
      onComplete(finalId, qrPayload);
    } catch (err) {
      setError('Failed to generate ID. Try again.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 py-10 px-4">
      <Card className="max-w-md mx-auto bg-gray-800 border-gray-700 shadow-lg">
        <CardHeader className="border-b border-gray-700">
          <div className="flex items-center gap-2">
            <User className="h-5 w-5 text-green-400" />
            <CardTitle className="text-lg font-bold text-white">Create Your ID — Step 2</CardTitle>
          </div>
          <p className="text-sm text-gray-400 mt-2">
            Enter your exact birthday. This is the final parameter used to derive your ID hash.
            Only the hash is stored — your birthday is never saved in cleartext.
          </p>
        </CardHeader>
        <CardContent className="p-6 space-y-5">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="birthday" className="text-white flex items-center gap-1.5">
                <User className="h-4 w-4" /> Exact Birthday
              </Label>
              <Input
                id="birthday"
                type="date"
                value={birthday}
                onChange={(e) => setBirthday(e.target.value)}
                className="bg-gray-700 border-gray-600 text-white"
                required
              />
            </div>

            {error && (
              <Alert variant="destructive" className="border-destructive/30 bg-red-900/10">
                <AlertDescription className="text-red-400">{error}</AlertDescription>
              </Alert>
            )}

            <div className="pt-4 border-t border-gray-700 flex gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={onBack}
                className="border-gray-600 text-gray-300 hover:bg-gray-700"
              >
                Back
              </Button>
              <Button
                type="submit"
                disabled={generating}
                className="bg-green-600 hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {generating ? 'Generating...' : 'Generate My ID'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
