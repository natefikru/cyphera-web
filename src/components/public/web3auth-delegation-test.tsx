'use client';

import { useState } from 'react';
import { useWeb3AuthSmartAccount } from '@/hooks/use-web3auth-smart-account';
import { useWeb3AuthInitialization } from '@/hooks/use-web3auth-initialization';
import { useAccount } from 'wagmi';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';
import { useEnvConfig } from '@/components/env/client';
import { TestTube, Loader2, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import { createAndSignDelegation, formatDelegation } from '@/lib/web3/utils/delegation';
import { useWeb3Auth } from '@web3auth/modal/react';
import { toMetaMaskSmartAccount, Implementation } from '@metamask/delegation-toolkit';
import { usePublicClient } from 'wagmi';
import { type Address } from 'viem';

// Type for Web3Auth user info with extended properties
interface ExtendedUserInfo {
  email?: string;
  name?: string;
  typeOfLogin?: string;
  [key: string]: unknown;
}

export function Web3AuthDelegationTest() {
  const { isAuthenticated, userInfo } = useWeb3AuthInitialization();
  const { address: wagmiAddress, isConnected: wagmiConnected } = useAccount();
  const {
    smartAccountAddress,
    isSmartAccountReady,
    isLoading: isSmartAccountLoading,
    error: smartAccountError,
    refreshSmartAccount,
  } = useWeb3AuthSmartAccount();

  const envConfig = useEnvConfig();
  const { toast } = useToast();
  const publicClient = usePublicClient();

  // Web3Auth instance for creating MetaMask smart account
  let web3Auth = null;
  try {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    web3Auth = useWeb3Auth().web3Auth;
  } catch {
    console.warn('⚠️ Web3Auth context not available');
  }

  const [testState, setTestState] = useState<{
    isRunning: boolean;
    result: 'idle' | 'success' | 'error';
    delegation: string | null;
    error: string | null;
    details: string | null;
  }>({
    isRunning: false,
    result: 'idle',
    delegation: null,
    error: null,
    details: null,
  });

  const typedUserInfo = userInfo as ExtendedUserInfo;

  const runDelegationTest = async () => {
    if (!isSmartAccountReady || !smartAccountAddress) {
      toast({
        variant: 'destructive',
        title: 'Smart Account Not Ready',
        description: 'Please wait for your smart account to be initialized.',
      });
      return;
    }

    if (!envConfig.delegateAddress) {
      toast({
        variant: 'destructive',
        title: 'Delegate Address Not Configured',
        description: 'The delegate address is not configured in the environment.',
      });
      return;
    }

    if (!web3Auth || !publicClient) {
      toast({
        variant: 'destructive',
        title: 'Web3Auth Not Ready',
        description: 'Web3Auth instance is not available.',
      });
      return;
    }

    setTestState({
      isRunning: true,
      result: 'idle',
      delegation: null,
      error: null,
      details: null,
    });

    try {
      console.log('🧪 Starting delegation test...');
      console.log('📍 Smart Account Address:', smartAccountAddress);
      console.log('🎯 Delegate Address:', envConfig.delegateAddress);

      // Step 1: Get the Web3Auth provider
      const provider = web3Auth.provider;
      if (!provider) {
        throw new Error('Web3Auth provider is not available');
      }

      // Step 2: Create a MetaMask smart account instance from Web3Auth
      console.log('🔄 Creating MetaMask smart account instance...');

      // Create an account object that wraps the Web3Auth provider
      const account = {
        address: smartAccountAddress as Address,
        signMessage: async (params: { message: any }) => {
          try {
            const result = await provider.request({
              method: 'personal_sign',
              params: [params.message, smartAccountAddress],
            });
            return result as `0x${string}`;
          } catch (error) {
            console.error('❌ Failed to sign message:', error);
            throw error;
          }
        },
        signTypedData: async (params: any) => {
          try {
            const result = await provider.request({
              method: 'eth_signTypedData_v4',
              params: [smartAccountAddress, JSON.stringify(params)],
            });
            return result as `0x${string}`;
          } catch (error) {
            console.error('❌ Failed to sign typed data:', error);
            throw error;
          }
        },
      };

      // Create the MetaMask smart account using the delegation toolkit
      const metaMaskSmartAccount = await toMetaMaskSmartAccount({
        client: publicClient,
        implementation: Implementation.Hybrid,
        deployParams: [smartAccountAddress, [], [], []],
        deploySalt: '0x',
        signatory: { account },
      });

      console.log('✅ MetaMask smart account created:', metaMaskSmartAccount.address);

      // Step 3: Create and sign the delegation
      console.log('🔏 Creating and signing delegation...');

      const delegation = await createAndSignDelegation(
        metaMaskSmartAccount,
        envConfig.delegateAddress as Address
      );

      console.log('✅ Delegation created successfully:', delegation);

      // Step 4: Format the delegation for display
      const formattedDelegation = formatDelegation(delegation);

      setTestState({
        isRunning: false,
        result: 'success',
        delegation: formattedDelegation,
        error: null,
        details: `Delegation created successfully!\n\nSmart Account: ${smartAccountAddress}\nDelegate Address: ${envConfig.delegateAddress}\nSignature: ${delegation.signature?.slice(0, 20)}...`,
      });

      toast({
        title: 'Delegation Test Successful',
        description: 'Smart account delegation was created and signed successfully!',
      });
    } catch (error) {
      console.error('❌ Delegation test failed:', error);

      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      let userFriendlyMessage = errorMessage;

      // Provide more specific error messages
      if (errorMessage.includes('User rejected')) {
        userFriendlyMessage =
          'You rejected the signature request. Please try again and approve the signing request.';
      } else if (errorMessage.includes('Smart account is required')) {
        userFriendlyMessage =
          'Smart account is not properly initialized. Please refresh and try again.';
      } else if (errorMessage.includes('Target address is required')) {
        userFriendlyMessage = 'Delegate address is not configured. Please contact support.';
      } else if (errorMessage.includes('signDelegation')) {
        userFriendlyMessage =
          'Failed to sign delegation. This might be due to network issues or wallet connectivity.';
      }

      setTestState({
        isRunning: false,
        result: 'error',
        delegation: null,
        error: userFriendlyMessage,
        details: `Error details: ${errorMessage}`,
      });

      toast({
        variant: 'destructive',
        title: 'Delegation Test Failed',
        description: userFriendlyMessage,
      });
    }
  };

  const getStatusIcon = () => {
    switch (testState.result) {
      case 'success':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'error':
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return <TestTube className="h-4 w-4" />;
    }
  };

  const getStatusText = () => {
    if (testState.isRunning) return 'Running...';
    switch (testState.result) {
      case 'success':
        return 'Success';
      case 'error':
        return 'Failed';
      default:
        return 'Ready';
    }
  };

  // Show authentication prompt if not authenticated
  if (!isAuthenticated || !userInfo) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TestTube className="h-5 w-5" />
            Web3Auth Delegation Test
          </CardTitle>
          <CardDescription>Test embedded smart account delegation functionality</CardDescription>
        </CardHeader>
        <CardContent>
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              <div className="space-y-2">
                <p className="text-sm">
                  To test the embedded smart account delegation functionality, please:
                </p>
                <ol className="text-sm space-y-1 ml-4 list-decimal">
                  <li>
                    Click <strong>&quot;Log In&quot;</strong> or{' '}
                    <strong>&quot;Sign Up&quot;</strong> in the header above
                  </li>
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
        <CardDescription>Test embedded smart account delegation functionality</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* User Status */}
        <div className="space-y-2">
          <h4 className="font-medium">Web3Auth Status</h4>
          <div className="flex flex-wrap gap-2">
            <Badge variant={isAuthenticated ? 'default' : 'secondary'}>
              {isAuthenticated ? 'Authenticated' : 'Not Authenticated'}
            </Badge>
            {typedUserInfo?.email && (
              <Badge variant="outline" className="text-xs">
                {typedUserInfo.email}
              </Badge>
            )}
            {typedUserInfo?.typeOfLogin && (
              <Badge variant="outline" className="text-xs">
                {typedUserInfo.typeOfLogin}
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
              <Badge variant="outline" className="text-xs">
                <Loader2 className="h-3 w-3 animate-spin mr-1" />
                Loading
              </Badge>
            )}
          </div>
          {smartAccountError && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Smart Account Error:{' '}
                {smartAccountError instanceof Error
                  ? smartAccountError.message
                  : String(smartAccountError)}
              </AlertDescription>
            </Alert>
          )}
        </div>

        {/* Delegation Configuration */}
        <div className="space-y-2">
          <h4 className="font-medium">Delegation Configuration</h4>
          <div className="flex flex-wrap gap-2">
            <Badge variant={envConfig.delegateAddress ? 'default' : 'destructive'}>
              {envConfig.delegateAddress ? 'Configured' : 'Not Configured'}
            </Badge>
            {envConfig.delegateAddress && (
              <Badge variant="outline" className="font-mono text-xs">
                {envConfig.delegateAddress.slice(0, 6)}...{envConfig.delegateAddress.slice(-4)}
              </Badge>
            )}
          </div>
          {!envConfig.delegateAddress && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Delegate address not configured. Set CYPHERA_DELEGATE_ADDRESS environment variable.
              </AlertDescription>
            </Alert>
          )}
        </div>

        {/* Test Controls */}
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <Button
              onClick={runDelegationTest}
              disabled={testState.isRunning || !isSmartAccountReady || !envConfig.delegateAddress}
              className="flex items-center gap-2"
            >
              {testState.isRunning ? <Loader2 className="h-4 w-4 animate-spin" /> : getStatusIcon()}
              {testState.isRunning ? 'Running Test...' : 'Run Delegation Test'}
            </Button>

            <Button
              variant="outline"
              onClick={refreshSmartAccount}
              disabled={isSmartAccountLoading}
              className="flex items-center gap-2"
            >
              <Loader2 className={`h-4 w-4 ${isSmartAccountLoading ? 'animate-spin' : ''}`} />
              Refresh Smart Account
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">Status:</span>
            <Badge
              variant={
                testState.result === 'success'
                  ? 'default'
                  : testState.result === 'error'
                    ? 'destructive'
                    : 'secondary'
              }
            >
              {getStatusText()}
            </Badge>
          </div>
        </div>

        {/* Test Results */}
        {testState.result !== 'idle' && (
          <div className="space-y-2">
            <h4 className="font-medium">Test Results</h4>
            {testState.result === 'success' && testState.delegation && (
              <div className="space-y-3">
                <div className="bg-green-50 border border-green-200 rounded-md p-3">
                  <p className="text-sm text-green-800 font-medium">✅ Delegation test passed!</p>
                  <p className="text-xs text-green-700 mt-1">
                    Smart account delegation was created and signed successfully.
                  </p>
                </div>
                {testState.details && (
                  <div className="bg-muted p-3 rounded-md">
                    <p className="text-sm font-medium mb-2">Details:</p>
                    <pre className="text-xs whitespace-pre-wrap">{testState.details}</pre>
                  </div>
                )}
                <details className="text-sm">
                  <summary className="cursor-pointer font-medium mb-2">
                    View Full Delegation Object
                  </summary>
                  <div className="bg-muted p-3 rounded-md">
                    <pre className="text-xs overflow-x-auto">{testState.delegation}</pre>
                  </div>
                </details>
              </div>
            )}
            {testState.result === 'error' && testState.error && (
              <div className="space-y-3">
                <div className="bg-red-50 border border-red-200 rounded-md p-3">
                  <p className="text-sm text-red-800 font-medium">❌ Delegation test failed!</p>
                  <p className="text-xs text-red-700 mt-1">{testState.error}</p>
                </div>
                {testState.details && (
                  <details className="text-sm">
                    <summary className="cursor-pointer font-medium mb-2">
                      View Error Details
                    </summary>
                    <div className="bg-muted p-3 rounded-md">
                      <pre className="text-xs whitespace-pre-wrap">{testState.details}</pre>
                    </div>
                  </details>
                )}
              </div>
            )}
          </div>
        )}

        {/* Debug Info */}
        <details className="text-sm">
          <summary className="cursor-pointer font-medium mb-2">Debug Information</summary>
          <div className="bg-muted p-3 rounded-md space-y-1">
            <div>
              <strong>Web3Auth Status:</strong>
            </div>
            <div className="ml-2">• Authenticated: {isAuthenticated ? '✅ Yes' : '❌ No'}</div>
            <div className="ml-2">• User Email: {typedUserInfo?.email || 'N/A'}</div>
            <div className="ml-2">• Login Method: {typedUserInfo?.typeOfLogin || 'N/A'}</div>
            <div className="ml-2">• Wagmi Connected: {wagmiConnected ? '✅ Yes' : '❌ No'}</div>
            <div className="ml-2">
              • Wagmi Address:{' '}
              {wagmiAddress ? `${wagmiAddress.slice(0, 6)}...${wagmiAddress.slice(-4)}` : 'N/A'}
            </div>

            <div className="pt-2">
              <strong>Smart Account Status:</strong>
            </div>
            <div className="ml-2">
              • Smart Account Ready: {isSmartAccountReady ? '✅ Yes' : '❌ No'}
            </div>
            <div className="ml-2">
              • Smart Account Address:{' '}
              {smartAccountAddress
                ? `${smartAccountAddress.slice(0, 6)}...${smartAccountAddress.slice(-4)}`
                : 'N/A'}
            </div>
            <div className="ml-2">• Is Loading: {isSmartAccountLoading ? '🔄 Yes' : '❌ No'}</div>
            <div className="ml-2">
              • Address Match: {wagmiAddress === smartAccountAddress ? '✅ Yes' : '❌ No'}
            </div>

            <div className="pt-2">
              <strong>Configuration:</strong>
            </div>
            <div className="ml-2">
              • Delegate Address:{' '}
              {envConfig.delegateAddress
                ? `${envConfig.delegateAddress.slice(0, 6)}...${envConfig.delegateAddress.slice(-4)}`
                : 'Not configured'}
            </div>
            <div className="ml-2">• Web3Auth Available: {web3Auth ? '✅ Yes' : '❌ No'}</div>
            <div className="ml-2">• Public Client: {publicClient ? '✅ Yes' : '❌ No'}</div>
          </div>
        </details>
      </CardContent>
    </Card>
  );
}
