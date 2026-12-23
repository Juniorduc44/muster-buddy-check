import { useState } from 'react';
import { deriveFinalId, encodeQrPayload } from '../id-hash';

interface EnrollmentStepTwoProps {
  hashOne: string;
  sessionHash: string;
  username: string;
  onComplete: (finalId: string, qrPayload: string) => void;
  onBack: () => void;
}

export function EnrollmentStepTwo({ hashOne, sessionHash, username, onComplete, onBack}: EnrollmentStepTwoProps) {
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

    // Validate YYYY-MM-DD format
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
    <form onSubmit={handleSubmit} className="max-w-md mx-auto p-6 space-y-4">
      <h2 className="text-xl font-semibold">Create Your ID — Step 2</h2>
      <p className="text-sm text-gray-500">
        Enter your exact birthday. This is the final parameter used to derive your ID hash.
        Only the hash is stored — your birthday is never saved in cleartext.
      </p>

      <div>
        <label className="block text-sm font-medium">Exact Birthday</label>
        <input
          type="date"
          value={birthday}
          onChange={(e) => setBirthday(e.target.value)}
          className="w-full border rounded px-3 py-2"
          required
        />
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex gap-3">
        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2 border rounded text-sm"
        >
          Back
        </button>
        <button
          type="submit"
          disabled={generating}
          className="px-4 py-2 bg-blue-600 text-white rounded text-sm disabled:opacity-50"
        >
          {generating ? 'Generating...' : 'Generate My ID'}
        </button>
      </div>
    </form>
  );
}