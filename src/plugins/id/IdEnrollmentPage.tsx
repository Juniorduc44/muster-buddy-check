import { useState } from 'react';
import { EnrollmentStepOne } from './components/EnrollmentStepOne';
import { EnrollmentStepTwo } from './components/EnrollmentStepTwo';
import { EnrollmentComplete } from './components/EnrollmentComplete';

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

  // Creator public key would come from the sheet record in production.
  // Read from env until per-sheet context is wired to the /id route.
  const creatorPublicKey = import.meta.env.VITE_ID_CREATOR_PUBLIC_KEY || '';
  const platformPublicKey = import.meta.env.VITE_ID_PLATFORM_PUBLIC_KEY || '';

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
      <EnrollmentComplete
        finalId={finalId}
        qrPayload={qrPayload}
        username={stepOneData.username}
        hashOne={stepOneData.hashOne}
        creatorPublicKey={creatorPublicKey}
        platformPublicKey={platformPublicKey}
        onDone={() => {
          setStep('one');
          setStepOneData(null);
          setFinalId('');
          setQrPayload('');
        }}
      />
    );
  }

  return null;
}