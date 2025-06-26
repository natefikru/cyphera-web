'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useWeb3AuthConnect, useWeb3AuthUser } from '@web3auth/modal/react';
import { Button } from '@/components/ui/button';
import { AlertCircle, LogIn } from 'lucide-react';

/**
 * An embedded Web3Auth login form that handles the entire authentication flow.
 */
export function EmbeddedWeb3AuthForm() {
  const [error, setError] = React.useState<string | null>(null);
  const [isAuthenticating, setIsAuthenticating] = React.useState(false);
  const router = useRouter();

  // Use our new custom Web3Auth hook
  const { connect, loading: connectLoading } = useWeb3AuthConnect();
  const { userInfo } = useWeb3AuthUser();
  const isWeb3AuthLoading = connectLoading;

  const handleLogin = async () => {
    try {
      setError(null);
      await connect();
    } catch (err: any) {
      console.error('Login failed:', err);
      setError(err.message || 'An unknown error occurred during login.');
    }
  };

  // This effect handles the backend authentication flow AFTER a successful Web3Auth login.
  React.useEffect(() => {
    const handlePostAuth = async () => {
      // We have user info, now authenticate with our backend
      if (userInfo) {
        setIsAuthenticating(true);
        setError(null);
        console.log('[POST-AUTH] UserInfo detected. Starting backend authentication.', userInfo);

        try {
          // The userInfo object from the new provider should contain the idToken
          const token = userInfo.idToken;

          if (!token) {
            throw new Error(
              'idToken is missing from Web3Auth userInfo. Cannot authenticate with backend.'
            );
          }

          console.log('[POST-AUTH] Calling /api/auth/web3auth...');
          const response = await fetch('/api/auth/web3auth', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token }), // We only need to send the token now
          });

          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.details || data.error || 'Backend authentication failed.');
          }

          console.log('[POST-AUTH] Backend authentication successful.', data);

          // Check onboarding status and redirect
          if (data.finishedOnboarding) {
            console.log('[POST-AUTH] User has finished onboarding. Redirecting to /dashboard.');
            router.push('/dashboard');
          } else {
            console.log('[POST-AUTH] User needs to onboard. Redirecting to /onboarding.');
            router.push('/onboarding');
          }
        } catch (err: any) {
          console.error('[POST-AUTH] Backend authentication process failed:', err);
          setError(err.message);
          setIsAuthenticating(false);
        }
      }
    };

    handlePostAuth();
  }, [userInfo, router]);

  if (isWeb3AuthLoading) {
    return <div className="text-center text-muted-foreground">Initializing Web3Auth...</div>;
  }

  if (isAuthenticating) {
    return <div className="text-center text-muted-foreground">Authenticating with backend...</div>;
  }

  return (
    <div className="w-full max-w-md space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold tracking-tight">Welcome to Cyphera</h2>
        <p className="text-sm text-muted-foreground">Connect with Google to access the platform</p>
      </div>

      <Button onClick={handleLogin} className="w-full" size="lg">
        <LogIn className="mr-2 h-5 w-5" />
        Connect with Google
      </Button>

      {error && (
        <div className="flex items-center space-x-2 rounded-md border border-destructive bg-destructive/10 p-3 text-sm text-destructive">
          <AlertCircle className="h-4 w-4" />
          <p>{error}</p>
        </div>
      )}
    </div>
  );
}
