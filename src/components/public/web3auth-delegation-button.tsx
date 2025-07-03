'use client';

import { useState, useEffect } from 'react';
import { type Address } from 'viem';
import { useWeb3AuthSmartAccount } from '@/hooks/use-web3auth-smart-account';
import { useWeb3AuthInitialization } from '@/hooks/use-web3auth-initialization';
import { useWeb3Auth } from '@web3auth/modal/react';
import { createAndSignDelegation, formatDelegation, createSalt } from '@/lib/web3/utils/delegation';
import { createDelegation } from '@metamask/delegation-toolkit';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { useEnvConfig } from '@/components/env/client';
import { Loader2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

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
    refreshSmartAccount 
  } = useWeb3AuthSmartAccount();
  
  // Get Web3Auth instance to access the underlying smart account
  const { web3Auth } = useWeb3Auth();
  
  const envConfig = useEnvConfig();
  const { toast } = useToast();

  const [showDelegationDialog, setShowDelegationDialog] = useState(false);
  const [signedDelegation, setSignedDelegation] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const [subscriptionSuccessful, setSubscriptionSuccessful] = useState(false);
  const [status, setStatus] = useState<'idle' | 'refreshing' | 'signing' | 'subscribing'>('idle');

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

    try {
      // Refresh smart account if not ready
      if (!smartAccountAddress) {
        setStatus('refreshing');
        await refreshSmartAccount();

        if (!smartAccountAddress) {
          throw new Error('Web3Auth smart account is not available');
        }
      }

      // Get delegate address
      setStatus('signing');
      const delegateAddress = await getCypheraDelegateAddress(envConfig.delegateAddress);

      // Since Web3Auth smart accounts are MetaMask smart accounts under the hood,
      // we need to access the delegation functionality through Web3Auth's provider
      if (!web3Auth?.provider) {
        throw new Error('Web3Auth provider not available.');
      }

      console.log('🔐 Creating delegation with Web3Auth smart account:', smartAccountAddress);

      // Create a proper MetaMask delegation using the delegation toolkit
      const delegationData = createDelegation({
        from: smartAccountAddress,
        to: delegateAddress,
        caveats: [],
      });

      // Create the delegation hash that needs to be signed
      const message = JSON.stringify(delegationData);
      
      let formattedDelegation: string;
      
      try {
        // Sign the delegation message using Web3Auth's provider
        const signature = await web3Auth.provider.request({
          method: 'personal_sign',
          params: [message, smartAccountAddress],
        }) as `0x${string}`;

        const signedDelegation = {
          ...delegationData,
          signature,
        };

        formattedDelegation = formatDelegation(signedDelegation);
        setSignedDelegation(formattedDelegation);
      } catch (signError) {
        console.error('❌ Delegation signing failed:', signError);
        throw new Error('Failed to sign delegation with Web3Auth smart account');
      }

      // Now proceed with subscription using the delegation
      setStatus('subscribing');

      // Parse the delegation back to object format for the API
      const parsedDelegation = JSON.parse(formattedDelegation);

      const subscriptionPayload = {
        product_token_id: productTokenId,
        subscriber_address: smartAccountAddress,  // Required by backend
        token_amount: tokenAmount?.toString() || "0",  // Required by backend
        delegation: parsedDelegation,  // Should be object, not string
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
    return 'Subscribe with Web3Auth';
  };

  const getStatusText = () => {
    switch (status) {
      case 'refreshing': return 'Preparing Smart Account...';
      case 'signing': return 'Waiting for Signature...';
      case 'subscribing': return 'Creating Subscription...';
      default: return getButtonText();
    }
  };

  return (
    <>
      <Button
        onClick={handleCreateDelegation}
        disabled={disabled || !isAuthenticated || !isSmartAccountReady || status !== 'idle'}
        variant="default"
        className="w-full py-6 text-base"
        suppressHydrationWarning
      >
        {status !== 'idle' ? (
          <>
            {mounted && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            <span suppressHydrationWarning>{getStatusText()}</span>
          </>
        ) : (
          <span suppressHydrationWarning>{getButtonText()}</span>
        )}
      </Button>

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