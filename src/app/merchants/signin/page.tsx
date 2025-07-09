'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertCircle, Building2, Shield, Loader2 } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import Link from 'next/link';
import { useWeb3AuthConnect, useWeb3AuthUser, useWeb3Auth } from "@web3auth/modal/react";
import { useAccount } from "wagmi";
import { AccountRequest, AccountType } from "@/types/account";
import { CreateWalletRequest } from "@/types/wallet";

export default function MerchantSignInPage() {
  const router = useRouter();
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [debugInfo, setDebugInfo] = useState<string>('');

  // Web3Auth hooks
  const { connect } = useWeb3AuthConnect();
  const { userInfo } = useWeb3AuthUser();
  const { web3Auth, isConnected } = useWeb3Auth();
  const { address } = useAccount();

  // Debug logging
  const addDebugInfo = useCallback((info: string) => {
    console.log(`[MerchantSignin] ${info}`);
    setDebugInfo(prev => prev + '\n' + info);
  }, []);

  // Check for existing session on page load
  useEffect(() => {
    checkExistingSession();
  }, []);

  // Auto-signin when Web3Auth is connected and we have user data
  const handleAutoSignIn = useCallback(async (providedUserInfo?: any) => {
    try {
      // Use provided userInfo or fall back to hook userInfo
      const currentUserInfo = providedUserInfo || userInfo;
      
      if (!currentUserInfo) {
        addDebugInfo('No user info available for signin');
        return;
      }

      addDebugInfo('Creating wallet data for signin...');
      
      // Get wallet address
      let walletAddress: string;
      try {
        if (web3Auth?.provider) {
          const accounts = await web3Auth.provider.request({
            method: "eth_accounts",
          }) as string[];
          walletAddress = accounts[0];
          addDebugInfo(`Got wallet address from web3Auth: ${walletAddress}`);
        } else {
          // Fallback to wagmi
          walletAddress = address || '';
          addDebugInfo(`Got wallet address from wagmi: ${walletAddress}`);
        }
      } catch (err) {
        addDebugInfo(`Error getting wallet address: ${err}`);
        throw new Error('Failed to get wallet address');
      }

      if (!walletAddress) {
        throw new Error('No wallet address available');
      }

      // Get user email
      const userEmail = currentUserInfo.email;
      if (!userEmail) {
        throw new Error('No email found in user info');
      }

      addDebugInfo(`Creating wallet data for: ${userEmail}`);

      const walletData: CreateWalletRequest = {
        wallet_address: walletAddress,
        wallet_type: "web3auth",
        network_type: "evm",
        is_primary: true,
        verified: true,
        metadata: {
          connector_name: "web3auth",
          created_via: "web3auth",
          is_smart_account: true,
          smart_account_type: "web3auth_smart_account",
          user_email: userEmail,
          web3auth_verifier: currentUserInfo.verifier || "unknown",
          web3auth_verifier_id: currentUserInfo.verifierId || userEmail,
        }
      };

      // Create account request with proper structure
      const accountRequest: AccountRequest = {
        name: currentUserInfo.name || currentUserInfo.email || 'Merchant Account',
        account_type: AccountType.MERCHANT,
        business_name: currentUserInfo.name || currentUserInfo.email?.split('@')[0] || 'Business',
        support_email: userEmail,
        wallet_data: walletData,
        metadata: {
          ownerWeb3AuthId: currentUserInfo.verifierId || userEmail, // ✅ Backend expects this
          verifier: currentUserInfo.verifier || "unknown", // ✅ Backend expects this
          verifierId: currentUserInfo.verifierId || userEmail,
          email: userEmail,
          name: currentUserInfo.name,
          profileImage: currentUserInfo.profileImage,
          raw_userInfo: currentUserInfo, // ✅ Backend uses this for JWT extraction
        }
      };

      addDebugInfo('Sending signin request to backend...');

      const response = await fetch('/api/auth/signin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(accountRequest),
      });

      if (!response.ok) {
        const errorData = await response.text();
        addDebugInfo(`Backend signin failed: ${response.status} - ${errorData}`);
        throw new Error(`Failed to sign in: ${response.status}`);
      }

      const result = await response.json();
      addDebugInfo('Backend signin successful!');

      // Check if user needs onboarding
      if (!result.account?.finished_onboarding) {
        addDebugInfo('Redirecting to onboarding...');
        router.push('/merchants/onboarding');
      } else {
        addDebugInfo('Redirecting to dashboard...');
        router.push('/merchants/dashboard');
      }

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred during signin';
      console.error('[MerchantSignin] Signin Error:', error);
      setError(errorMessage);
      addDebugInfo(`Signin Error: ${errorMessage}`);
      setIsProcessing(false);
    }
  }, [userInfo, web3Auth, address, router, addDebugInfo]);

  useEffect(() => {
    // Disabled auto-signin to prevent conflicts with direct polling in handleSignIn
    // if (isConnected && userInfo && !isProcessing) {
    //   addDebugInfo('Web3Auth connected with user data, proceeding with signin...');
    //   handleAutoSignIn();
    // }
  }, [isConnected, userInfo, isProcessing, handleAutoSignIn, addDebugInfo]);

  const checkExistingSession = async () => {
    try {
      addDebugInfo('Checking existing session...');
      const response = await fetch('/api/auth/me', {
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const session = await response.json();
        addDebugInfo(`Found existing session for: ${session.user?.email || session.email}`);
        
        // Check onboarding status
        if (session.account?.finished_onboarding) {
          addDebugInfo('Onboarding complete, redirecting to dashboard');
          router.push('/merchants/dashboard');
        } else {
          addDebugInfo('Onboarding incomplete, redirecting to onboarding');
          router.push('/merchants/onboarding');
        }
        return;
      }
      
      addDebugInfo('No existing session found');
    } catch (error) {
      addDebugInfo(`Session check failed: ${error}`);
    }
  };

  const handleSignIn = async () => {
    try {
      setIsProcessing(true);
      setError(null);
      addDebugInfo('Starting Web3Auth connection...');

      // Check if already connected
      if (isConnected && userInfo) {
        addDebugInfo('Already connected, proceeding with signin...');
        await handleAutoSignIn();
        return;
      }

      // Connect to Web3Auth
      addDebugInfo('Calling Web3Auth connect()...');
      await connect();
      addDebugInfo('Web3Auth connect() completed, waiting for connection state...');
      
      // Poll for connection status with detailed logging
      const maxWait = 15000; // 15 seconds
      const startTime = Date.now();
      let pollCount = 0;
      
      while (Date.now() - startTime < maxWait) {
        pollCount++;
        
        // Try to get user info directly from web3Auth if hook isn't working
        let directUserInfo = null;
        try {
          if (web3Auth?.connected) {
            directUserInfo = await web3Auth.getUserInfo();
          }
        } catch (err) {
          addDebugInfo(`Failed to get direct user info: ${err}`);
        }
        
        addDebugInfo(`Poll ${pollCount}: isConnected=${isConnected}, userInfo=${!!userInfo}, web3Auth.connected=${web3Auth?.connected}, directUserInfo=${!!directUserInfo}`);
        
        // Check if we have what we need (prefer hook userInfo, fallback to direct)
        const availableUserInfo = userInfo || directUserInfo;
        
        if ((isConnected || web3Auth?.connected) && availableUserInfo) {
          addDebugInfo('Connection successful! Proceeding with signin...');
          
          // Temporarily set userInfo if we got it directly
          if (!userInfo && directUserInfo) {
            addDebugInfo('Using direct user info from web3Auth.getUserInfo()');
          }
          
          await handleAutoSignIn(availableUserInfo);
          return;
        }
        
        // Wait before next check
        await new Promise(resolve => setTimeout(resolve, 500));
      }
      
      // If we get here, connection timed out
      addDebugInfo('Connection timeout - checking final states...');
      addDebugInfo(`Final state: isConnected=${isConnected}, userInfo=${!!userInfo}, web3Auth.connected=${web3Auth?.connected}`);
      
      // Try one more time with current state, including direct user info
      let finalUserInfo = null;
      try {
        if (web3Auth?.connected) {
          finalUserInfo = await web3Auth.getUserInfo();
        }
      } catch (err) {
        addDebugInfo(`Failed to get final user info: ${err}`);
      }
      
      const availableFinalUserInfo = userInfo || finalUserInfo;
      
      if ((isConnected || web3Auth?.connected) && availableFinalUserInfo) {
        addDebugInfo('Found connection on timeout check, proceeding...');
        await handleAutoSignIn(availableFinalUserInfo);
        return;
      }
      
      throw new Error('Web3Auth connection timed out. Please try again.');

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      console.error('[MerchantSignin] Connection Error:', error);
      setError(errorMessage);
      addDebugInfo(`Connection Error: ${errorMessage}`);
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-4">
            <Building2 className="h-8 w-8 text-indigo-600 mr-2" />
            <span className="text-2xl font-bold text-gray-900">Cyphera</span>
          </div>
          <Link 
            href="/public/signin" 
            className="text-sm text-indigo-600 hover:text-indigo-500 transition-colors"
          >
            Customer Sign In
          </Link>
        </div>

        {/* Sign In Card */}
        <Card className="shadow-xl border-0">
          <CardHeader className="text-center space-y-2">
            <div className="mx-auto w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center mb-4">
              <Shield className="h-6 w-6 text-indigo-600" />
            </div>
            <CardTitle className="text-2xl font-bold text-gray-900">Merchant Portal</CardTitle>
            <CardDescription className="text-gray-600">
              Sign in to manage your business, products, and subscriptions
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            {error && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-md">
                <div className="flex items-center">
                  <AlertCircle className="h-4 w-4 text-red-500 mr-2" />
                  <span className="text-sm text-red-700">{error}</span>
                </div>
              </div>
            )}

            <Button
              onClick={handleSignIn}
              disabled={isProcessing}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-3 rounded-lg transition-colors"
              size="lg"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  {userInfo ? 'Signing In...' : 'Connecting...'}
                </>
              ) : (
                'Sign In with Web3Auth'
              )}
            </Button>

            <p className="text-xs text-center text-gray-500">
              New to Cyphera? Your account will be created automatically
            </p>

            {/* Debug Info (only show in development) */}
            {process.env.NODE_ENV === 'development' && debugInfo && (
              <details className="mt-4">
                <summary className="text-xs text-gray-500 cursor-pointer">Debug Info</summary>
                <pre className="text-xs text-gray-400 mt-2 p-2 bg-gray-50 rounded whitespace-pre-wrap max-h-40 overflow-y-auto">
                  {debugInfo}
                </pre>
              </details>
            )}
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="text-center mt-8">
          <p className="text-xs text-gray-500">
            © 2024 Cyphera. Secure Web3 subscription platform.
          </p>
        </div>
      </div>
    </div>
  );
} 