'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Web3AuthLogin } from '@/components/auth/web3auth-login';

export default function HomePage() {
  const searchParams = useSearchParams();
  const [redirectTo, setRedirectTo] = useState<string | null>(null);

  // Note: Auth cookies are httpOnly and cannot be read from client-side
  // User authentication state will be handled by middleware redirects
  useEffect(() => {
    // Check if we have a redirect parameter from middleware
    const redirect = searchParams.get('redirect');
    if (redirect) {
      setRedirectTo(redirect);
    }
  }, [searchParams]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <Web3AuthLogin redirectTo={redirectTo} autoConnect={true} />
    </div>
  );
}
