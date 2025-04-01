'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { useAccount } from 'wagmi';
import { Loader2, RefreshCw } from 'lucide-react';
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
  productTokenId?: string;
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

export function DelegationButton({
  productId,
  productTokenId,
  disabled = false,
}: DelegationButtonProps) {
  // Removed console.log that was causing re-renders
  const { isConnected, address } = useAccount();
  const { smartAccount, smartAccountAddress, isWalletCompatible, isMetaMask, createSmartAccount } =
    useSmartAccount();

  const [showDelegationDialog, setShowDelegationDialog] = useState(false);
  const [signedDelegation, setSignedDelegation] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const [subscriptionSuccessful, setSubscriptionSuccessful] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [currentStatus, setCurrentStatus] = useState<
    'idle' | 'creating' | 'signing' | 'subscribing' | 'complete' | 'retrying'
  >('idle');
  const { toast } = useToast();

  useEffect(() => {
    setMounted(true);
  }, []);

  // Handle retry and check if we need to recreate the smart account
  const handleRetrySmartAccount = useCallback(async () => {
    if (!isConnected || !address || isBusy) return;

    try {
      setRetrying(true);
      setCurrentStatus('retrying');

      await createSmartAccount();

      toast({
        title: 'Smart Account Refreshed',
        description: 'Your smart account has been refreshed successfully.',
      });
    } catch (error) {
      console.error('Failed to retry smart account creation:', error);
      toast({
        title: 'Smart Account Refresh Failed',
        description: error instanceof Error ? error.message : 'An unexpected error occurred',
        variant: 'destructive',
      });
    } finally {
      setRetrying(false);
      setCurrentStatus('idle');
    }
  }, [isConnected, address, isBusy, createSmartAccount, toast]);

  async function handleCreateDelegation() {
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
        await createSmartAccount();

        // Check again after creation attempt
        if (!smartAccountAddress || !smartAccount) {
          throw new Error('Failed to create smart account. Please try again.');
        }
      }

      // Check for smart account object
      if (!smartAccount) {
        // Try to refresh the smart account
        await handleRetrySmartAccount();

        // Check again after retry
        if (!smartAccount) {
          throw new Error(
            'Smart account not ready. Please try refreshing the page or recreating your smart account.'
          );
        }
      }

      if (!productTokenId) {
        throw new Error('ProductToken ID is required');
      }

      // Proceed with delegation creation
      const delegateAddress = await getCypheraDelegateAddress();

      // Create and sign the delegation
      const delegation = await createAndSignDelegation(smartAccount, delegateAddress);

      // Format the delegation for display
      const formattedDelegation = formatDelegation(delegation);
      setSignedDelegation(formattedDelegation);

      // Now submit the subscription with delegation
      setCurrentStatus('subscribing');

      // Prepare the subscription request
      const subscribeRequest = {
        subscriber_address: smartAccountAddress,
        product_token_id: productTokenId,
        delegation: delegation,
      };

      // Custom replacer function to handle BigInt serialization
      const replacer = (key: string, value: any) => {
        if (typeof value === 'bigint') {
          return value.toString();
        }
        return value;
      };

      // Submit the subscription request using a direct API call to Next.js route
      try {
        // Safely stringify the request payload
        const requestBody = JSON.stringify(subscribeRequest, replacer);

        const response = await fetch(`/api/public/products/${productId}/subscribe`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: requestBody,
        });

        // Parse the response - handle potential errors
        let subscriptionResult;
        try {
          subscriptionResult = await response.json();
        } catch (parseError: any) {
          throw new Error(`Failed to parse API response: ${parseError.message}`);
        }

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
      } catch (apiError) {
        throw apiError;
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
      setCurrentStatus('idle');
    }
  }

  // Display refresh button if we have address but no object
  const showRefreshButton = smartAccountAddress && !smartAccount && !isBusy;

  return (
    <>
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex space-x-2 w-full">
              <Button
                onClick={handleCreateDelegation}
                disabled={disabled || isBusy || retrying}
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
                            : currentStatus === 'retrying'
                              ? 'Refreshing Account...'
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
                          : 'Subscribe'}
                  </span>
                )}
              </Button>

              {showRefreshButton && (
                <Button
                  onClick={handleRetrySmartAccount}
                  variant="outline"
                  className="py-6"
                  disabled={retrying}
                >
                  {retrying ? (
                    <ClientOnlyIcon icon={Loader2} className="h-5 w-5 animate-spin" />
                  ) : (
                    <ClientOnlyIcon icon={RefreshCw} className="h-5 w-5" />
                  )}
                </Button>
              )}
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
                      : !smartAccount
                        ? 'Smart account object not available. Click refresh.'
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
