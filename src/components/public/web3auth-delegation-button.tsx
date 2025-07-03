'use client';

import { useState, useEffect } from 'react';
import { Hex, type Address } from 'viem';
import { useWeb3AuthSmartAccount } from '@/hooks/use-web3auth-smart-account';
import { useWeb3AuthInitialization } from '@/hooks/use-web3auth-initialization';
import { useWeb3Auth } from '@web3auth/modal/react';
import { formatDelegation } from '@/lib/web3/utils/delegation';
import { createDelegation, MetaMaskSmartAccount } from '@metamask/delegation-toolkit';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { useEnvConfig } from '@/components/env/client';
import { Loader2, AlertCircle, CheckCircle } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';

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

interface Web3AuthDelegationButtonProps {
  priceId: string;
  productTokenId?: string;
  disabled?: boolean;
  requiredChainId?: number;
  tokenAddress?: Address | undefined;
  tokenAmount?: bigint | null;
  tokenSymbol?: string | undefined;
  productName?: string;
}

export function Web3AuthDelegationButton({
  priceId,
  productTokenId,
  disabled = false,
  tokenAmount,
}: Web3AuthDelegationButtonProps) {
  const { isAuthenticated } = useWeb3AuthInitialization();
  const {
    smartAccountAddress,
    isSmartAccountReady,
    isDeployed,
    deploymentSupported,
    checkDeploymentStatus,
    deploySmartAccount,
  } = useWeb3AuthSmartAccount();

  // Get Web3Auth instance to access the underlying smart account
  const { web3Auth } = useWeb3Auth();

  const envConfig = useEnvConfig();
  const { toast } = useToast();

  const [showDelegationDialog, setShowDelegationDialog] = useState(false);
  const [signedDelegation, setSignedDelegation] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const [subscriptionSuccessful, setSubscriptionSuccessful] = useState(false);
  const [status, setStatus] = useState<
    'idle' | 'checking' | 'deploying' | 'signing' | 'subscribing'
  >('idle');

  useEffect(() => setMounted(true), []);

  async function handleCreateDelegation() {
    if (status !== 'idle') {
      toast({
        title: 'Please wait',
        description: 'A request is already being processed.',
        variant: 'destructive',
      });
      return;
    }

    if (!isAuthenticated) {
      toast({
        title: 'Authentication required',
        description: 'Please sign in with Web3Auth to subscribe.',
        variant: 'destructive',
      });
      return;
    }

    if (!productTokenId) {
      toast({
        title: 'Missing Product Token',
        description: 'Product token ID is required.',
        variant: 'destructive',
      });
      return;
    }

    if (!smartAccountAddress) {
      toast({
        title: 'Smart Account Not Ready',
        description: 'Web3Auth smart account is not available.',
        variant: 'destructive',
      });
      return;
    }

    try {
      // Step 1: Check deployment status
      setStatus('checking');
      console.log('🔍 Checking smart account deployment status via bytecode...');

      let accountIsDeployed = isDeployed;

      // If deployment status is unknown, check it via bytecode
      if (accountIsDeployed === null) {
        accountIsDeployed = await checkDeploymentStatus();
      }

      // Step 2: Deploy only if not deployed (based on bytecode check)
      if (!accountIsDeployed) {
        if (!deploymentSupported) {
          throw new Error('Smart account deployment is not supported on this network');
        }

        setStatus('deploying');
        console.log(
          '🚀 Smart account not deployed (no bytecode found), deploying via AccountAbstractionProvider...'
        );

        await deploySmartAccount();

        console.log('✅ Smart account deployed successfully!');

        toast({
          title: 'Smart Account Deployed',
          description: 'Your smart account has been deployed with sponsored gas.',
        });
      } else {
        console.log('✅ Smart account is already deployed (bytecode verified)');
      }

      // Step 3: Create delegation
      setStatus('signing');
      console.log('🔐 Creating delegation...');

      // Get delegate address
      const delegateAddress = await getCypheraDelegateAddress(envConfig.delegateAddress);

      // Access the smart account through Web3Auth's AccountAbstractionProvider
      if (!web3Auth?.accountAbstractionProvider?.smartAccount) {
        throw new Error('Web3Auth smart account not available for delegation signing.');
      }

      console.log('🔐 Creating delegation with smart account:', smartAccountAddress);
      console.log('🔐 Delegating to:', delegateAddress);

      // Cast the Web3Auth smart account to MetaMaskSmartAccount to access signDelegation method
      const smartAccount = web3Auth.accountAbstractionProvider.smartAccount as MetaMaskSmartAccount;

      //TODO: update code for specific caveat enforcers
      // Create delegation using the MetaMask delegation toolkit
      const delegation = createDelegation({
        from: smartAccountAddress, // The subscriber's smart account address
        to: delegateAddress, // The Cyphera delegate address
        caveats: [], // No caveats for this implementation
      });

      console.log('🔐 Delegation created:', delegation);

      // Sign the delegation using the smart account's signDelegation method
      const signature = (await smartAccount.signDelegation({
        delegation,
      })) as Hex;

      console.log('🔐 Delegation signed:', signature);

      // Create the final signed delegation
      const signedDelegation = {
        ...delegation,
        signature,
      };

      console.log('🔐 Final signed delegation:', signedDelegation);

      // Step 4: Create subscription
      setStatus('subscribing');
      console.log('📝 Creating subscription...');

      // Parse the delegation back to object format for the API
      const formattedDelegation = formatDelegation(signedDelegation);
      setSignedDelegation(formattedDelegation);

      const subscriptionPayload = {
        product_token_id: productTokenId,
        subscriber_address: smartAccountAddress, // Required by backend
        token_amount: tokenAmount?.toString() || '0', // Required by backend
        delegation: signedDelegation, // Should be object, not string
      };

      const response = await fetch('/api/public/prices/' + priceId + '/subscribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(subscriptionPayload),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to create subscription');
      }

      const subscriptionResult = await response.json();
      console.log('✅ Subscription created successfully:', subscriptionResult);

      setSubscriptionSuccessful(true);
      setShowDelegationDialog(true);

      toast({
        title: 'Subscription created!',
        description: 'Your Web3Auth smart account subscription is now active.',
      });
    } catch (error) {
      console.error('Web3Auth delegation error:', error);
      toast({
        title: 'Subscription failed',
        description: error instanceof Error ? error.message : 'An unexpected error occurred',
        variant: 'destructive',
      });
    } finally {
      setStatus('idle');
    }
  }

  const getButtonText = () => {
    if (!isAuthenticated) return 'Sign In to Subscribe';
    if (!isSmartAccountReady) return 'Smart Account Loading...';
    if (!deploymentSupported) return 'Network Not Supported';
    if (isDeployed === false && deploymentSupported) return 'Deploy & Subscribe';
    return 'Subscribe with Web3Auth';
  };

  const getStatusText = () => {
    switch (status) {
      case 'checking':
        return 'Checking smart account...';
      case 'deploying':
        return 'Deploying smart account...';
      case 'signing':
        return 'Waiting for signature...';
      case 'subscribing':
        return 'Creating subscription...';
      default:
        return getButtonText();
    }
  };

  const getStatusIcon = () => {
    if (status === 'checking') return <Loader2 className="mr-2 h-4 w-4 animate-spin" />;
    if (status === 'deploying') return <Loader2 className="mr-2 h-4 w-4 animate-spin" />;
    if (status === 'signing') return <Loader2 className="mr-2 h-4 w-4 animate-spin" />;
    if (status === 'subscribing') return <Loader2 className="mr-2 h-4 w-4 animate-spin" />;
    return null;
  };

  const isButtonDisabled = () => {
    return (
      disabled ||
      !isAuthenticated ||
      !isSmartAccountReady ||
      status !== 'idle' ||
      !deploymentSupported
    );
  };

  return (
    <>
      <div className="space-y-3">
        {/* Deployment status indicator */}
        {isAuthenticated && isSmartAccountReady && (
          <div className="text-sm">
            {isDeployed === true && (
              <Alert className="border-green-200 bg-green-50">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <AlertDescription className="text-green-700">
                  Smart account is deployed and ready (bytecode verified)
                </AlertDescription>
              </Alert>
            )}

            {isDeployed === false && deploymentSupported && (
              <Alert className="border-blue-200 bg-blue-50">
                <AlertCircle className="h-4 w-4 text-blue-600" />
                <AlertDescription className="text-blue-700">
                  Smart account needs deployment (no bytecode found) - gasless via
                  AccountAbstractionProvider
                </AlertDescription>
              </Alert>
            )}

            {isDeployed === null && deploymentSupported && (
              <Alert className="border-yellow-200 bg-yellow-50">
                <AlertCircle className="h-4 w-4 text-yellow-600" />
                <AlertDescription className="text-yellow-700">
                  Checking smart account deployment status via bytecode...
                </AlertDescription>
              </Alert>
            )}

            {!deploymentSupported && (
              <Alert className="border-orange-200 bg-orange-50">
                <AlertCircle className="h-4 w-4 text-orange-600" />
                <AlertDescription className="text-orange-700">
                  Network doesn&apos;t support smart account deployment
                </AlertDescription>
              </Alert>
            )}
          </div>
        )}

        <Button
          onClick={handleCreateDelegation}
          disabled={isButtonDisabled()}
          variant="default"
          className="w-full py-6 text-base"
          suppressHydrationWarning
        >
          {status !== 'idle' && mounted ? (
            <>
              {getStatusIcon()}
              <span suppressHydrationWarning>{getStatusText()}</span>
            </>
          ) : (
            <span suppressHydrationWarning>{getButtonText()}</span>
          )}
        </Button>
      </div>

      {signedDelegation && (
        <Dialog open={showDelegationDialog} onOpenChange={setShowDelegationDialog}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>
                {subscriptionSuccessful ? 'Subscription Created' : 'Delegation Created'}
              </DialogTitle>
              <DialogDescription>
                {subscriptionSuccessful
                  ? 'Your subscription has been created successfully using your Web3Auth smart account.'
                  : 'Share this delegation link with someone else to let them pay for this product.'}
              </DialogDescription>
            </DialogHeader>
            <div className="flex flex-col space-y-4">
              <div className="bg-muted p-4 rounded-md overflow-auto">
                <pre className="text-xs whitespace-pre-wrap break-all">{signedDelegation}</pre>
              </div>
              <Button
                onClick={() => {
                  navigator.clipboard.writeText(signedDelegation);
                  toast({
                    title: 'Copied',
                    description: 'Delegation copied to clipboard',
                  });
                }}
              >
                Copy Delegation
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
