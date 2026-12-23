import { useState } from 'react';
import { EnrollmentStepOne } from './components/EnrollmentStepOne';
import { EnrollmentStepTwo } from './components/EnrollmentStepTwo';
import { EnrollmentComplete } from './components/EnrollmentComplete';
import { CreatorKeyPicker } from './components/CreatorKeyPicker';

/**
 * ID plugin enrollment flow.
 * Feature-flagged off by default (ID_FEATURE_ENABLED in constants).
 * All crypto runs client-side; server only stores final ID hash.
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
  const [step, setStep] = useState<Step>('one');
  const [stepOneData, setStepOneData] = useState<StepOneData | null>(null);
  const [finalId, setFinalId] = useState('');
  const [qrPayload, setQrPayload] = useState('');
  const [creatorPublicKey, setCreatorPublicKey] = useState('');

  // Platform key is fixed from env. Creator key can be loaded from a
  // per-sheet localStorage choice (generate / upload), falling back to
  // VITE_ID_CREATOR_PUBLIC_KEY env var when nothing is stored yet.
  const guestSheetId = localStorage.getItem('guest_sheet_id') || undefined;
  const storageKey = guestSheetId
    ? `id_creator_public_key_${guestSheetId}`
    : 'id_creator_public_key';
  const platformPublicKey = import.meta.env.VITE_ID_PLATFORM_PUBLIC_KEY || '';

  const resolvedCreatorKey =
    creatorPublicKey || localStorage.getItem(storageKey) ||
    import.meta.env.VITE_ID_CREATOR_PUBLIC_KEY ||
    '';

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
    return (
      <>
        {!resolvedCreatorKey && (
          <CreatorKeyPicker
            sheetId={guestSheetId}
            initialKey={resolvedCreatorKey}
            onKeyResolved={setCreatorPublicKey}
          />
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
          }}
        />
      </>
    );
  }

  return null;
}