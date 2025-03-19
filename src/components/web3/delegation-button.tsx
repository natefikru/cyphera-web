'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { useAccount } from 'wagmi';
import { Loader2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useToast } from '@/components/ui/use-toast';
import { useSmartAccount } from '@/lib/web3/hooks/useSmartAccount';
import { createAndSignDelegation, formatDelegation } from '@/lib/web3/delegation/utils';
import { submitSubscription } from '@/services/cyphera-api/subscribe';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

// Client-only icon component to prevent hydration mismatches
function ClientOnlyIcon({ icon: Icon, ...props }: { icon: any; [key: string]: any }) {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) {
    return <span className={props.className || ''} />;
  }

  return <Icon {...props} />;
}

interface DelegationButtonProps {
  productId: string;
  disabled?: boolean;
}

// Function to get the Cyphera delegate address from environment variables or API
async function getCypheraDelegateAddress(): Promise<`0x${string}`> {
  try {
    // Try to get the address from environment variable first
    const delegateAddress = process.env.NEXT_PUBLIC_CYPHERA_DELEGATE_ADDRESS;

    if (delegateAddress && delegateAddress.startsWith('0x')) {
      return delegateAddress as `0x${string}`;
    }

    // If not available in environment, fetch from API
    const response = await fetch('/api/config/delegate-address');
    const data = await response.json();

    if (!data.success || !data.address) {
      throw new Error('Failed to get delegate address');
    }

    return data.address as `0x${string}`;
  } catch (error) {
    console.error('Error getting delegate address:', error);
    // No fallback - throw an error if the delegate address is not configured
    throw new Error('Cyphera delegate address is not configured. Please contact support.');
  }
}

export function DelegationButton({ productId, disabled = false }: DelegationButtonProps) {
  const { isConnected, address } = useAccount();
  const { smartAccount, smartAccountAddress, isWalletCompatible, isMetaMask } = useSmartAccount();
  const [showDelegationDialog, setShowDelegationDialog] = useState(false);
  const [signedDelegation, setSignedDelegation] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const [subscriptionSuccessful, setSubscriptionSuccessful] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [currentStatus, setCurrentStatus] = useState<
    'idle' | 'creating' | 'signing' | 'subscribing' | 'complete'
  >('idle');
  const { toast } = useToast();

  useEffect(() => {
    setMounted(true);
  }, []);

  // Monitor smart account changes
  useEffect(() => {
    console.log('👀 DELEGATION: Smart Account State:', {
      smartAccountAddress,
      hasSmartAccount: !!smartAccount,
      smartAccountType: smartAccount ? typeof smartAccount : 'undefined',
    });
  }, [smartAccount, smartAccountAddress]);

  async function handleCreateDelegation() {
    console.log('🔍 DELEGATION: Button Clicked - Debug Info:', {
      isConnected,
      address,
      isWalletCompatible,
      smartAccountAddress,
      smartAccount: smartAccount ? 'Present' : 'Not Present',
      smartAccountType: smartAccount ? typeof smartAccount : 'undefined',
    });

    // Check if request is already pending
    if (isBusy) {
      toast({
        title: 'Please wait',
        description: 'A request is already being processed.',
        variant: 'destructive',
      });
      return;
    }

    // Check if wallet is connected
    if (!isConnected || !address) {
      toast({
        title: 'Wallet not connected',
        description: 'Please connect your wallet to subscribe to this product.',
        variant: 'destructive',
      });
      return;
    }

    try {
      setIsBusy(true);
      setCurrentStatus('creating');

      // Check for smart account address
      if (!smartAccountAddress) {
        console.error('❌ DELEGATION: Smart account address not available');
        toast({
          title: 'Smart Account Not Ready',
          description: 'Please wait for your smart account to be created or try again later.',
          variant: 'destructive',
        });
        setIsBusy(false);
        setCurrentStatus('idle');
        return;
      }

      // Handle case where address exists but smartAccount object is missing
      if (!smartAccount) {
        console.warn(
          '⚠️ DELEGATION: Smart account object not available, but address is present. Using simplified subscription without delegation.'
        );
        await handleSimplifiedSubscription();
        return;
      }

      // Proceed with delegation if we have the full smart account
      const delegateAddress = await getCypheraDelegateAddress();
      console.log(`📝 DELEGATION: Creating delegation to ${delegateAddress}`);

      const delegation = await createAndSignDelegation(smartAccount, delegateAddress);

      setSignedDelegation(formatDelegation(delegation));
      console.log('✅ DELEGATION: Created delegation successfully:', delegation);

      // Now submit the subscription with delegation
      setCurrentStatus('subscribing');
      console.log('📤 DELEGATION: Submitting subscription with delegation');

      const subscriptionResult = await submitSubscription(
        productId,
        delegation,
        smartAccountAddress
      );

      console.log('📥 DELEGATION: Subscription result:', subscriptionResult);

      if (subscriptionResult.success) {
        setCurrentStatus('complete');
        setShowDelegationDialog(true);
        setSubscriptionSuccessful(true);
        toast({
          title: 'Subscription created!',
          description: 'You have successfully subscribed to this product.',
        });
      } else {
        throw new Error(subscriptionResult.message || 'Failed to create subscription');
      }
    } catch (error) {
      console.error('❌ DELEGATION: Error in delegation process:', error);
      toast({
        title: 'Subscription failed',
        description: error instanceof Error ? error.message : 'An unexpected error occurred',
        variant: 'destructive',
      });
    } finally {
      setIsBusy(false);
    }
  }

  // Handle subscription without delegation when smartAccount is not available
  async function handleSimplifiedSubscription() {
    try {
      setCurrentStatus('subscribing');
      console.log('🧩 DELEGATION: Attempting simplified subscription without delegation object');

      // Create a product token ID
      const productTokenId = `${productId}-token-default`;

      // Create a simplified subscription request
      const subscriptionPayload = {
        subscriber_address: smartAccountAddress,
        product_token_id: productTokenId,
        // No delegation field provided
      };

      console.log('📤 DELEGATION: Sending simplified subscription request:', subscriptionPayload);

      // Call the regular subscription endpoint
      const response = await fetch(`/api/public/products/${productId}/subscribe`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(subscriptionPayload),
      });

      if (!response.ok) {
        console.error('❌ DELEGATION: Subscription request failed with status:', response.status);
        const errorText = await response.text();
        console.error('Error response:', errorText);
        throw new Error(`Subscription request failed with status ${response.status}`);
      }

      const subscriptionResult = await response.json();
      console.log('📥 DELEGATION: Received subscription response:', subscriptionResult);

      if (subscriptionResult.success) {
        setCurrentStatus('complete');
        setShowDelegationDialog(true);
        setSubscriptionSuccessful(true);
        toast({
          title: 'Subscription created!',
          description: 'You have successfully subscribed to this product.',
        });
      } else {
        throw new Error(subscriptionResult.message || 'Failed to create subscription');
      }
    } catch (error) {
      console.error('❌ DELEGATION: Error creating simplified subscription:', error);
      toast({
        title: 'Subscription failed',
        description: error instanceof Error ? error.message : 'An unexpected error occurred',
        variant: 'destructive',
      });
      setCurrentStatus('idle');
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <>
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <div>
              <Button
                onClick={handleCreateDelegation}
                disabled={disabled || isBusy}
                variant="default"
                className="w-full py-6 text-base"
                suppressHydrationWarning
              >
                {isBusy ? (
                  <>
                    {mounted && (
                      <ClientOnlyIcon icon={Loader2} className="mr-2 h-4 w-4 animate-spin" />
                    )}
                    <span suppressHydrationWarning>
                      {currentStatus === 'creating'
                        ? 'Creating Delegation...'
                        : currentStatus === 'signing'
                          ? 'Waiting for MetaMask...'
                          : currentStatus === 'subscribing'
                            ? 'Creating Subscription...'
                            : 'Processing...'}
                    </span>
                  </>
                ) : (
                  <span suppressHydrationWarning>
                    {!isConnected
                      ? 'Connect Wallet to Subscribe'
                      : !isMetaMask
                        ? 'MetaMask Required'
                        : !isWalletCompatible
                          ? 'Wallet Not Compatible'
                          : !smartAccountAddress
                            ? 'Subscribe'
                            : 'Subscribe'}
                  </span>
                )}
              </Button>
            </div>
          </TooltipTrigger>
          <TooltipContent>
            <p>
              {!isConnected
                ? 'Connect your wallet to subscribe to the product'
                : !isMetaMask
                  ? 'MetaMask is required for delegation'
                  : !isWalletCompatible
                    ? 'Your wallet does not support message signing'
                    : !smartAccountAddress
                      ? 'Create a smart account first'
                      : isBusy
                        ? 'Subscribing to product...'
                        : 'Subscribe to product'}
            </p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

      {signedDelegation && (
        <Dialog open={showDelegationDialog} onOpenChange={setShowDelegationDialog}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>
                {subscriptionSuccessful ? 'Subscription Created' : 'Delegation Created'}
              </DialogTitle>
              <DialogDescription>
                {subscriptionSuccessful
                  ? 'Your subscription has been created successfully. You can share this delegation link if you want someone else to pay for this product.'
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
