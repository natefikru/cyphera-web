'use client';

import { useState, useEffect } from 'react';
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
import { useSmartAccount } from '@/lib/web3/hooks/useWalletPermissions';
import { createAndSignDelegation, formatDelegation } from '@/lib/web3/delegation/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useEnvConfig } from '@/components/env/client';
import type { Address } from 'viem';
// import type { PriceResponse } from '@/types/product'; // Removed as no longer used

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
  priceId: string;
  productTokenId?: string;
  disabled?: boolean;
  requiredChainId?: number;
  tokenAddress?: Address | undefined;
  tokenAmount?: bigint | null;
  tokenSymbol?: string | undefined;
  productName?: string;
}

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

export function DelegationButton({
  priceId,
  productTokenId,
  disabled = false,
  requiredChainId,
  tokenAmount,
}: DelegationButtonProps) {
  const { isConnected } = useAccount();
  const { smartAccount, smartAccountAddress, isWalletCompatible, isMetaMask, createSmartAccount } =
    useSmartAccount();
  const envConfig = useEnvConfig();

  const [showDelegationDialog, setShowDelegationDialog] = useState(false);
  const [signedDelegation, setSignedDelegation] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const [subscriptionSuccessful, setSubscriptionSuccessful] = useState(false);
  const [status, setStatus] = useState<'idle' | 'creating' | 'signing' | 'subscribing'>('idle');
  const { toast } = useToast();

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

    if (!isConnected) {
      toast({
        title: 'Wallet not connected',
        description: 'Please connect your wallet to subscribe.',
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

    if (requiredChainId === undefined) {
      toast({
        title: 'Configuration Error',
        description: 'Required network information is missing.',
        variant: 'destructive',
      });
      return;
    }

    try {
      // Create smart account if needed
      if (!smartAccountAddress || !smartAccount) {
        setStatus('creating');
        await createSmartAccount();

        if (!smartAccountAddress || !smartAccount) {
          throw new Error('Failed to create smart account');
        }
      }

      // Create delegation
      setStatus('signing');
      const delegateAddress = await getCypheraDelegateAddress(envConfig.delegateAddress);
      const delegation = await createAndSignDelegation(smartAccount, delegateAddress);
      const formattedDelegation = formatDelegation(delegation);
      setSignedDelegation(formattedDelegation);

      // Submit subscription
      setStatus('subscribing');
      const subscribeRequest = {
        subscriber_address: smartAccountAddress,
        product_token_id: productTokenId,
        delegation,
        token_amount: tokenAmount?.toString() || '0',
      };

      const response = await fetch(`/api/public/prices/${priceId}/subscribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(subscribeRequest, (_, value) =>
          typeof value === 'bigint' ? value.toString() : value
        ),
      });

      const result = await response.json();
      if (!result.success) throw new Error(result.message || 'Failed to create subscription');

      setShowDelegationDialog(true);
      setSubscriptionSuccessful(true);
      toast({
        title: 'Subscription created!',
        description: 'You have successfully subscribed to this product.',
      });
    } catch (error) {
      console.error('Delegation error:', error);
      toast({
        title: 'Subscription failed',
        description: error instanceof Error ? error.message : 'An unexpected error occurred',
        variant: 'destructive',
      });
    } finally {
      setStatus('idle');
    }
  }

  const buttonText = !isConnected
    ? 'Connect Wallet to Subscribe'
    : !isMetaMask
      ? 'MetaMask Required'
      : !isWalletCompatible
        ? 'Wallet Not Compatible'
        : 'Subscribe';

  const tooltipText = !isConnected
    ? 'Connect your wallet to subscribe to the product'
    : !isMetaMask
      ? 'MetaMask is required for delegation'
      : !isWalletCompatible
        ? 'Your wallet does not support message signing'
        : !smartAccountAddress
          ? 'Create a smart account first'
          : !smartAccount
            ? 'Smart account object not available'
            : status !== 'idle'
              ? 'Subscribing to product...'
              : 'Subscribe to product';

  return (
    <>
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex space-x-2 w-full">
              <Button
                onClick={handleCreateDelegation}
                disabled={disabled || status !== 'idle'}
                variant="default"
                className="w-full py-6 text-base"
                suppressHydrationWarning
              >
                {status !== 'idle' ? (
                  <>
                    {mounted && (
                      <ClientOnlyIcon icon={Loader2} className="mr-2 h-4 w-4 animate-spin" />
                    )}
                    <span suppressHydrationWarning>
                      {status === 'creating'
                        ? 'Creating Smart Account...'
                        : status === 'signing'
                          ? 'Waiting for MetaMask...'
                          : 'Creating Subscription...'}
                    </span>
                  </>
                ) : (
                  <span suppressHydrationWarning>{buttonText}</span>
                )}
              </Button>

              {smartAccountAddress && !smartAccount && status === 'idle' && (
                <Button
                  onClick={createSmartAccount}
                  variant="outline"
                  className="py-6"
                  disabled={status !== 'idle'}
                >
                  <ClientOnlyIcon icon={RefreshCw} className="h-5 w-5" />
                </Button>
              )}
            </div>
          </TooltipTrigger>
          <TooltipContent>
            <p>{tooltipText}</p>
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
