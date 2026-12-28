'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '../../../hooks/useAuth';
import AuthCard from '../../../components/AuthCard';

export default function VerifyEmailPage() {
  const { token } = useParams();
  const router = useRouter();
  const { verifyEmail } = useAuth();
  const [verifying, setVerifying] = useState(false);

  // A button, because mail scanners open links and would use up the one-time token
  const handleVerify = async () => {
    setVerifying(true);
    const result = await verifyEmail(token);
    setVerifying(false);
    if (result.success) {
      router.push('/auth/login');
    }
  };

  return (
    <AuthCard title="Verify your email">
      <button onClick={handleVerify} disabled={verifying} className="btn-primary btn-lg w-full">
        {verifying ? 'Verifying...' : 'Verify my email'}
      </button>
    </AuthCard>
  );
}
