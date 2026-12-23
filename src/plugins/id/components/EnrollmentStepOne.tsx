import { useState } from 'react';
import { generateSessionHash, deriveHashOne } from '../id-hash';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertTriangle, ShieldCheck, User, Mail } from 'lucide-react';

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

export function EnrollmentStepOne({ onComplete }: EnrollmentStepOneProps) {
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
    <div className="min-h-screen bg-gray-900 py-10 px-4">
      <Card className="max-w-md mx-auto bg-gray-800 border-gray-700 shadow-lg">
        <CardHeader className="border-b border-gray-700">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-green-400" />
            <CardTitle className="text-lg font-bold text-white">Create Your ID — Step 1</CardTitle>
          </div>
          <p className="text-sm text-gray-400 mt-2">
            Enter your details. A session hash is generated in your browser and never sent to the server.
          </p>
        </CardHeader>
        <CardContent className="p-6 space-y-5">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="firstName" className="text-white flex items-center gap-1.5">
                <User className="h-4 w-4" /> First Name
              </Label>
              <Input
                id="firstName"
                type="text"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="bg-gray-700 border-gray-600 text-white"
                autoComplete="given-name"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="lastName" className="text-white flex items-center gap-1.5">
                <User className="h-4 w-4" /> Last Name
              </Label>
              <Input
                id="lastName"
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="bg-gray-700 border-gray-600 text-white"
                autoComplete="family-name"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="age" className="text-white flex items-center gap-1.5">
                <Mail className="h-4 w-4" /> Age
              </Label>
              <Input
                id="age"
                type="number"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="bg-gray-700 border-gray-600 text-white"
                min="1"
                max="150"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="username" className="text-white flex items-center gap-1.5">
                <Mail className="h-4 w-4" /> Username
              </Label>
              <Input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                onBlur={handleUsernameBlur}
                className="bg-gray-700 border-gray-600 text-white"
                autoComplete="username"
                required
              />
              {usernameStatus === 'available' && (
                <p className="text-xs text-green-400 flex items-center gap-1">
                  <span className="h-3 w-3 bg-green-600 rounded-full" /> Username available
                </p>
              )}
              {usernameStatus === 'taken' && (
                <p className="text-xs text-red-400">Username taken</p>
              )}
            </div>

            {error && (
              <Alert variant="destructive" className="border-destructive/30 bg-red-900/10">
                <AlertDescription className="text-red-400">{error}</AlertDescription>
              </Alert>
            )}

            {/* Mandatory enrollment backup — matches main app card conventions */}
            <div className="rounded-lg border border-amber-800 bg-amber-900/20 p-4 space-y-3">
              <div className="flex gap-2">
                <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0" />
                <div className="text-sm text-amber-200 leading-relaxed">
                  <p className="font-medium">Download Your Enrollment Backup (Required)</p>
                  <p className="text-xs text-amber-300 mt-1">
                    This file contains your raw enrollment details. Download and keep it safe — it is
                    your only copy and is required before you can continue to Step 2.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={downloadBackup}
                className="w-full h-10 px-4 bg-green-600 hover:bg-green-700 text-white rounded-md text-sm font-medium transition-colors"
              >
                Download Backup File
              </button>
              <div className="flex items-start gap-2 text-sm">
                <Checkbox
                  checked={backupConfirmed}
                  onChange={(e) => setBackupConfirmed(e.target.checked)}
                  className="mt-0.5"
                />
                <span className="text-gray-300 leading-relaxed">
                  I have downloaded and saved my enrollment backup. I understand it is my only copy
                  and I must keep it safe.
                </span>
              </div>
            </div>

            <div className="pt-4 border-t border-gray-700 flex justify-end">
              <Button
                type="submit"
                disabled={!backupConfirmed}
                className="bg-green-600 hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Continue to Step 2
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
