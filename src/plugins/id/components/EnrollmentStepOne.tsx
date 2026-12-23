import { useState } from 'react';
import { generateSessionHash, deriveHashOne } from '../id-hash';

interface EnrollmentStepOneProps {
  onComplete: (data: {
    firstName: string;
    lastName: string;
    age: number;
    username: string;
    sessionHash: string;
    hashOne: string;
  }) => void;
}

export function EnrollmentStepOne({ onComplete}: EnrollmentStepOneProps) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [age, setAge] = useState('');
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');
  const [usernameStatus, setUsernameStatus] = useState<'idle' | 'checking' | 'available' | 'taken'>('idle');
  const [backupConfirmed, setBackupConfirmed] = useState(false);

  const handleUsernameBlur = async () => {
    if (!username) return;
    setUsernameStatus('checking');
    // TODO: check uniqueness against id_users table via Supabase
    setUsernameStatus('available'); // placeholder until wired
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!firstName || !lastName || !age || !username) {
      setError('All fields are required.');
      return;
    }
    const ageNum = parseInt(age, 10);
    if (isNaN(ageNum) || ageNum < 1 || ageNum > 150) {
      setError('Enter a valid age.');
      return;
    }
    if (usernameStatus === 'taken') {
      setError('That username is already taken.');
      return;
    }

    const sessionHash = generateSessionHash();
    const hashOne = await deriveHashOne(firstName, lastName, ageNum, username, sessionHash);

    onComplete({ firstName, lastName, age: ageNum, username, sessionHash, hashOne });
  };

  const downloadBackup = () => {
    const backup = JSON.stringify(
      { firstName, lastName, age, username, savedAt: new Date().toISOString() },
      null,
      2
    );
    const blob = new Blob([backup], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `id-backup-${username || 'draft'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-md mx-auto p-6 space-y-4">
      <h2 className="text-xl font-semibold">Create Your ID — Step 1</h2>
      <p className="text-sm text-gray-500">Enter your details. A session hash is generated in your browser and never sent to the server.</p>

      <div>
        <label className="block text-sm font-medium">First Name</label>
        <input
          type="text"
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
          className="w-full border rounded px-3 py-2"
          autoComplete="given-name"
        />
      </div>

      <div>
        <label className="block text-sm font-medium">Last Name</label>
        <input
          type="text"
          value={lastName}
          onChange={(e) => setLastName(e.target.value)}
          className="w-full border rounded px-3 py-2"
          autoComplete="family-name"
        />
      </div>

      <div>
        <label className="block text-sm font-medium">Age</label>
        <input
          type="number"
          value={age}
          onChange={(e) => setAge(e.target.value)}
          className="w-full border rounded px-3 py-2"
          min="1"
          max="150"
        />
      </div>

      <div>
        <label className="block text-sm font-medium">Username</label>
        <input
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          onBlur={handleUsernameBlur}
          className="w-full border rounded px-3 py-2"
          autoComplete="username"
        />
        {usernameStatus === 'available' && (
          <p className="text-xs text-green-600">Username available</p>
        )}
        {usernameStatus === 'taken' && (
          <p className="text-xs text-red-600">Username taken</p>
        )}
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="border rounded p-4 bg-amber-50">
        <p className="text-sm font-medium mb-1">Download Your Enrollment Backup (Required)</p>
        <p className="text-xs text-gray-700 mb-3">
          This file contains your raw enrollment details. Download and keep it safe — it is your
          only copy and is required before you can continue to Step 2.
        </p>
        <button
          type="button"
          onClick={downloadBackup}
          className="px-4 py-2 border rounded text-sm"
        >
          Download Backup File
        </button>
        <label className="flex items-start gap-2 text-sm mt-3">
          <input
            type="checkbox"
            checked={backupConfirmed}
            onChange={(e) => setBackupConfirmed(e.target.checked)}
            className="mt-1"
          />
          <span className="text-sm">
            I have downloaded and saved my enrollment backup. I understand it is my only copy
            and I must keep it safe.
          </span>
        </label>
      </div>

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={!backupConfirmed}
          className="px-4 py-2 rounded text-sm disabled:opacity-50 disabled:cursor-not-allowed bg-blue-600 text-white"
        >
          Continue to Step 2
        </button>
      </div>
    </form>
  );
}