import { useAuth } from '@/contexts/AuthContext';
import { useEffect, useState } from 'react';
import { EnrollmentStepOne } from './components/EnrollmentStepOne';
import { EnrollmentStepTwo } from './components/EnrollmentStepTwo';
import { EnrollmentComplete } from './components/EnrollmentComplete';
import { CreatorKeyPicker } from './components/CreatorKeyPicker';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertTriangle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

/**
 * ID plugin enrollment flow.
 * Feature-flagged off by default (ID_FEATURE_ENABLED in constants).
 * All crypto runs client-side; server only stores final ID hash.
 *
 * Creator key rules:
 * - The sheet creator (mustersheets.creator_id === auth user) may generate or
 *   upload a creator key. It is stored per-sheet in localStorage and canonicalised
 *   in id_sheets.creator_public_key.
 * - Regular attendees (and guests) cannot create or upload a creator key. If no
 *   creator key is configured for the sheet, encrypted backup is simply
 *   unavailable for them — they still complete enrollment without it.
 */
type Step = 'one' | 'two' | 'complete';

interface StepOneData {
  firstName: string;
  lastName: string;
  age: number;
  username: string;
  sessionHash: string;
  hashOne: string;
}

export default function IdEnrollmentPage() {
  const { user } = useAuth();
  const [step, setStep] = useState<Step>('one');
  const [stepOneData, setStepOneData] = useState<StepOneData | null>(null);
  const [finalId, setFinalId] = useState('');
  const [qrPayload, setQrPayload] = useState('');
  const [creatorKey, setCreatorKey] = useState('');
  const [isCreator, setIsCreator] = useState(false);
  const [keysLoaded, setKeysLoaded] = useState(false);

  const guestSheetId = localStorage.getItem('guest_sheet_id') || undefined;
  const platformPublicKey = import.meta.env.VITE_ID_PLATFORM_PUBLIC_KEY || '';
  const storageKey = guestSheetId
    ? `id_creator_public_key_${guestSheetId}`
    : 'id_creator_public_key';

  // Load canonical creator key from id_sheets + check if user is the sheet creator.
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      // Try to read the sheet's stored creator public key (canonical source).
      if (guestSheetId) {
        try {
          const { data, error } = await supabase
            .from('id_sheets')
            .select('creator_public_key')
            .eq('sheet_id', guestSheetId)
            .maybeSingle();
          if (!cancelled && !error && data?.creator_public_key) {
            setCreatorKey(data.creator_public_key);
          }
        } catch {
          // RLS may block reads — fall back to localStorage / env below.
        }
      }
      // Only an authenticated user who created the sheet may set the creator key.
      if (guestSheetId && user) {
        try {
          const { data, error } = await supabase
            .from('mustersheets')
            .select('creator_id')
            .eq('id', guestSheetId)
            .maybeSingle();
          if (!cancelled) {
            setIsCreator(!error && data?.creator_id === user.id);
          }
        } catch {
          if (!cancelled) setIsCreator(false);
        }
      } else if (!cancelled) {
        setIsCreator(false);
      }
      if (!cancelled) setKeysLoaded(true);
    };
    load();
    return () => { cancelled = true; };
  }, [guestSheetId, user]);

  // Resolve final creator key: DB value > localStorage choice > env var fallback.
  useEffect(() => {
    if (!keysLoaded) return;
    const stored = localStorage.getItem(storageKey);
    const envKey = import.meta.env.VITE_ID_CREATOR_PUBLIC_KEY || '';
    setCreatorKey((current) => current || stored || envKey);
  }, [creatorKey, keysLoaded, storageKey]);

  const resolvedCreatorKey = creatorKey;
  const hasCreatorKey = Boolean(resolvedCreatorKey);
  const showPicker = !hasCreatorKey && isCreator && keysLoaded;

  if (step === 'one') {
    return (
      <EnrollmentStepOne
        onComplete={(data) => {
          setStepOneData(data);
          setStep('two');
        }}
      />
    );
  }

  if (step === 'two' && stepOneData) {
    return (
      <EnrollmentStepTwo
        hashOne={stepOneData.hashOne}
        sessionHash={stepOneData.sessionHash}
        username={stepOneData.username}
        onBack={() => setStep('one')}
        onComplete={(id, qr) => {
          setFinalId(id);
          setQrPayload(qr);
          setStep('complete');
        }}
      />
    );
  }

  if (step === 'complete' && stepOneData) {
    const isConfigured = Boolean(resolvedCreatorKey && platformPublicKey);

    return (
      <>
        {!hasCreatorKey && keysLoaded && (
          <Card className="max-w-md mx-auto bg-gray-800 border-gray-700 shadow-lg">
            <CardHeader className="border-b border-gray-700">
              <CardTitle className="text-lg font-bold text-white flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-amber-400" />
                Encrypted Backup Not Available
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              {isCreator ? (
                <CreatorKeyPicker
                  sheetId={guestSheetId}
                  initialKey=""
                  onKeyResolved={setCreatorKey}
                />
              ) : (
                <p className="text-sm text-gray-300">
                  Encrypted ID backups require the sheet creator to set up a creator key
                  for this sheet. Please contact the sheet owner or sign in as the
                  creator to enable encrypted recovery backups. Your ID can still be
                  created without encrypted backup.
                </p>
              )}
            </CardContent>
          </Card>
        )}
        <EnrollmentComplete
          finalId={finalId}
          qrPayload={qrPayload}
          username={stepOneData.username}
          hashOne={stepOneData.hashOne}
          creatorPublicKey={resolvedCreatorKey}
          platformPublicKey={platformPublicKey}
          onDone={() => {
            setStep('one');
            setStepOneData(null);
            setFinalId('');
            setQrPayload('');
            setCreatorKey('');
          }}
        />
      </>
    );
  }

  return null;
}
