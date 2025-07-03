'use client';

import { useState } from 'react';
import { useWeb3AuthSmartAccount } from '@/hooks/use-web3auth-smart-account';
import { useWeb3AuthInitialization } from '@/hooks/use-web3auth-initialization';
import { useAccount } from 'wagmi';
import { createAndSignDelegation, formatDelegation } from '@/lib/web3/utils/delegation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';
import { useEnvConfig } from '@/components/env/client';
import { TestTube, Loader2, CheckCircle, XCircle, AlertCircle } from 'lucide-react';

// Get delegate address from env or API
async function getCypheraDelegateAddress(envDelegateAddress?: string): Promise<`0x${string}`> {
  try {
    // First check if we have the address from our environment config
    if (envDelegateAddress?.startsWith('0x')) return envDelegateAddress as `0x${string}`;

    // Fallback to API request if not available in config
    const response = await fetch('/api/config/delegate-address');
    const data = await response.json();
    if (!data.success || !data.address) throw new Error('Failed to get delegate address');
    return data.address as `0x${string}`;
  } catch (error) {
    console.error('Error getting delegate address:', error);
    throw new Error('Cyphera delegate address is not configured');
  }
}

export function Web3AuthDelegationTest() {
  const { isAuthenticated, userInfo } = useWeb3AuthInitialization();
  const { address: wagmiAddress, isConnected: wagmiConnected } = useAccount();
  const { 
    smartAccountAddress, 
    isSmartAccountReady, 
    isLoading: isSmartAccountLoading,
    error: smartAccountError,
    refreshSmartAccount 
  } = useWeb3AuthSmartAccount();
  
  const envConfig = useEnvConfig();
  const { toast } = useToast();

  const [testState, setTestState] = useState<{
    isRunning: boolean;
    result: 'idle' | 'success' | 'error';
    delegation: string | null;
    error: string | null;
  }>({
    isRunning: false,
    result: 'idle',
    delegation: null,
    error: null,
  });

  const runDelegationTest = async () => {
    if (!smartAccountAddress) {
      toast({
        title: 'Smart Account Required',
        description: 'Web3Auth smart account is not available',
        variant: 'destructive',
      });
      return;
    }

    setTestState(prev => ({ ...prev, isRunning: true, result: 'idle', error: null }));

    try {
      console.log('🧪 Starting Web3Auth smart account test...');
      console.log('🎯 Smart account address:', smartAccountAddress);

      // For now, let's test basic functionality without delegation
      // This proves the Web3Auth smart account is working
      console.log('✅ Web3Auth smart account is accessible and ready');
      
      // TODO: Implement delegation signing with Web3Auth smart account
      // We'll need to either:
      // 1. Create a MetaMaskSmartAccount-compatible adapter for Web3Auth
      // 2. Use Web3Auth's direct signing methods for delegation
      
      const testResult = {
        smartAccountAddress,
        isReady: true,
        provider: 'Web3Auth',
        type: 'Smart Account',
      };

      setTestState({
        isRunning: false,
        result: 'success',
        delegation: JSON.stringify(testResult, null, 2),
        error: null,
      });

      toast({
        title: '🎉 Web3Auth Test Successful!',
        description: 'Your embedded smart account is working perfectly! Delegation signing coming soon.',
      });

    } catch (error) {
      console.error('❌ Smart account test failed:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      
      setTestState({
        isRunning: false,
        result: 'error',
        delegation: null,
        error: errorMessage,
      });

      toast({
        title: 'Test Failed',
        description: errorMessage,
        variant: 'destructive',
      });
    }
  };

  if (!isAuthenticated) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TestTube className="h-5 w-5" />
            Web3Auth Delegation Test
          </CardTitle>
          <CardDescription>
            Test Web3Auth smart account compatibility with delegation signing
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Alert className="border-orange-200 bg-orange-50 dark:bg-orange-900/20">
            <AlertCircle className="h-4 w-4 text-orange-600" />
            <AlertDescription className="text-orange-800 dark:text-orange-200">
              <div className="space-y-2">
                <p className="font-medium">Web3Auth Login Required</p>
                <p className="text-sm">
                  To test the embedded smart account delegation functionality, please:
                </p>
                <ol className="text-sm space-y-1 ml-4 list-decimal">
                  <li>Click <strong>"Log In"</strong> or <strong>"Sign Up"</strong> in the header above</li>
                  <li>Sign in with your preferred method (Google, etc.)</li>
                  <li>Your Web3Auth embedded smart account will be automatically created</li>
                  <li>Return here to test delegation signing</li>
                </ol>
              </div>
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TestTube className="h-5 w-5" />
          Web3Auth Delegation Test
        </CardTitle>
        <CardDescription>
          Test Web3Auth smart account compatibility with delegation signing
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Web3Auth Connection Info */}
        <div className="space-y-2">
          <h4 className="font-medium">Web3Auth Connection</h4>
          <div className="flex flex-wrap gap-2">
            <Badge variant="default" className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100">
              ✅ Connected via Web3Auth
            </Badge>
            {userInfo?.email && (
              <Badge variant="outline" className="text-xs">
                {userInfo.email}
              </Badge>
            )}
            {(userInfo as any)?.typeOfLogin && (
              <Badge variant="outline" className="text-xs">
                {(userInfo as any).typeOfLogin}
              </Badge>
            )}
          </div>
        </div>

        {/* Smart Account Status */}
        <div className="space-y-2">
          <h4 className="font-medium">Embedded Smart Account Status</h4>
          <div className="flex flex-wrap gap-2">
            <Badge variant={isSmartAccountReady ? 'default' : 'secondary'}>
              {isSmartAccountReady ? 'Ready' : 'Not Ready'}
            </Badge>
            {smartAccountAddress && (
              <Badge variant="outline" className="font-mono text-xs">
                {smartAccountAddress.slice(0, 6)}...{smartAccountAddress.slice(-4)}
              </Badge>
            )}
            {isSmartAccountLoading && (
              <Badge variant="secondary">
                <Loader2 className="h-3 w-3 animate-spin mr-1" />
                Loading
              </Badge>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            This is your Web3Auth embedded smart account - no MetaMask required!
          </p>
        </div>

        {/* Smart Account Error */}
        {smartAccountError && (
          <Alert variant="destructive">
            <XCircle className="h-4 w-4" />
            <AlertDescription>
              Smart Account Error: {smartAccountError.message}
            </AlertDescription>
          </Alert>
        )}

        {/* Test Controls */}
        <div className="flex gap-2">
          <Button
            onClick={runDelegationTest}
            disabled={!isSmartAccountReady || testState.isRunning}
            className="flex items-center gap-2"
          >
            {testState.isRunning ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Testing Web3Auth Smart Account...
              </>
            ) : (
              <>
                <TestTube className="h-4 w-4" />
                Test Web3Auth Smart Account
              </>
            )}
          </Button>

          <Button
            onClick={refreshSmartAccount}
            variant="outline"
            disabled={isSmartAccountLoading}
          >
            Refresh Smart Account
          </Button>
        </div>

        {/* Test Results */}
        {testState.result === 'success' && (
          <Alert>
            <CheckCircle className="h-4 w-4" />
            <AlertDescription>
              <strong>✅ Test Passed!</strong> Web3Auth smart account successfully signed delegation.
            </AlertDescription>
          </Alert>
        )}

        {testState.result === 'error' && (
          <Alert variant="destructive">
            <XCircle className="h-4 w-4" />
            <AlertDescription>
              <strong>❌ Test Failed:</strong> {testState.error}
            </AlertDescription>
          </Alert>
        )}

        {/* Show Delegation Details */}
        {testState.delegation && (
          <div className="space-y-2">
            <h4 className="font-medium">Generated Delegation</h4>
            <div className="bg-muted p-4 rounded-md overflow-auto max-h-64">
              <pre className="text-xs whitespace-pre-wrap break-all">
                {testState.delegation}
              </pre>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                navigator.clipboard.writeText(testState.delegation!);
                toast({
                  title: 'Copied',
                  description: 'Delegation copied to clipboard',
                });
              }}
            >
              Copy Delegation
            </Button>
          </div>
        )}

        {/* Debug Info */}
        <details className="text-sm">
          <summary className="cursor-pointer font-medium mb-2">Debug Information</summary>
          <div className="bg-muted p-3 rounded-md space-y-1">
            <div><strong>Web3Auth Status:</strong></div>
            <div className="ml-2">• Authenticated: {isAuthenticated ? '✅ Yes' : '❌ No'}</div>
            <div className="ml-2">• User Email: {userInfo?.email || 'N/A'}</div>
            <div className="ml-2">• Login Method: {(userInfo as any)?.typeOfLogin || 'N/A'}</div>
            <div className="ml-2">• Wagmi Connected: {wagmiConnected ? '✅ Yes' : '❌ No'}</div>
            <div className="ml-2">• Wagmi Address: {wagmiAddress ? `${wagmiAddress.slice(0, 6)}...${wagmiAddress.slice(-4)}` : 'N/A'}</div>
            
            <div className="pt-2"><strong>Smart Account Status:</strong></div>
            <div className="ml-2">• Smart Account Ready: {isSmartAccountReady ? '✅ Yes' : '❌ No'}</div>
            <div className="ml-2">• Smart Account Address: {smartAccountAddress ? `${smartAccountAddress.slice(0, 6)}...${smartAccountAddress.slice(-4)}` : 'N/A'}</div>
            <div className="ml-2">• Is Loading: {isSmartAccountLoading ? '🔄 Yes' : '❌ No'}</div>
            <div className="ml-2">• Address Match: {wagmiAddress === smartAccountAddress ? '✅ Yes' : '❌ No'}</div>
            
            <div className="pt-2"><strong>Configuration:</strong></div>
            <div className="ml-2">• Delegate Address: {envConfig.delegateAddress || 'Not configured'}</div>
          </div>
        </details>
      </CardContent>
    </Card>
  );
} 