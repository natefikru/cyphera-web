'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { EmbeddedWeb3AuthForm } from '@/components/auth/embedded-web3auth-form';

export default function AuthPage() {
  const [isMounted, setIsMounted] = useState(false);

  // Handle hydration mismatch by setting mounted state
  useEffect(() => {
    setIsMounted(true);
  }, []);

  // If client-side hydration hasn't happened yet, render a simplified version
  // to avoid hydration mismatch warnings
  if (!isMounted) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Welcome to Cyphera</CardTitle>
            <CardDescription>
              Connect your wallet to access the Web3 subscription platform
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="animate-pulse bg-gray-200 h-10 rounded"></div>
              <div className="animate-pulse bg-gray-200 h-10 rounded"></div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Welcome to Cyphera</CardTitle>
          <CardDescription>
            Connect your wallet to access the Web3 subscription platform
          </CardDescription>
        </CardHeader>
        <CardContent>
          <EmbeddedWeb3AuthForm />
        </CardContent>
      </Card>
    </div>
  );
}
