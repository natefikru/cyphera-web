'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { useAccount, useChainId } from 'wagmi';
import { Loader2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useToast } from '@/components/ui/use-toast';
import { useWalletPermissions } from '@/lib/web3/hooks/useWalletPermissions';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useEnvConfig } from '@/components/env/client';
import type { Address } from 'viem';
import type { PriceResponse } from '@/types/product';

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

interface PermissionButtonProps {
  priceId: string;
  productTokenId?: string;
  disabled?: boolean;
  requiredChainId?: number;
  tokenAddress?: Address | undefined;
  tokenAmount?: bigint | null;
  tokenSymbol?: string | undefined;
  productName?: string;
  productPrice?: PriceResponse;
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

// Helper to convert product interval to seconds
function getIntervalInSeconds(price?: PriceResponse): number {
  if (!price || !price.interval_type) return 0; // Default or error, adjust as needed

  const count = price.interval_count || 1;
  switch (price.interval_type) {
    case '1min':
      return count * 60;
    case '5mins':
      return count * 5 * 60;
    case 'daily':
      return count * 24 * 60 * 60;
    case 'week':
      return count * 7 * 24 * 60 * 60;
    case 'month':
      return count * 30 * 24 * 60 * 60; // Approximation for 30 days
    case 'year':
      return count * 365 * 24 * 60 * 60; // Approximation for 365 days
    default:
      return 0; // Or throw an error for unknown interval
  }
}

export function DelegationButton({
  priceId,
  productTokenId,
  disabled = false,
  requiredChainId,
  tokenAddress,
  tokenAmount,
  tokenSymbol,
  productName,
  productPrice,
}: PermissionButtonProps) {
  const { isConnected } = useAccount();
  const walletChainId = useChainId();
  const {
    eoaAddress,
    erc7715WalletClient,
    isLoadingPermissionsWallet,
    isWalletCompatible,
    isMetaMask,
  } = useWalletPermissions();
  const envConfig = useEnvConfig();

  const [showPermissionResultDialog, setShowPermissionResultDialog] = useState(false);
  const [grantedPermissionsJson, setGrantedPermissionsJson] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const [subscriptionSuccessful, setSubscriptionSuccessful] = useState(false);
  const [status, setStatus] = useState<'idle' | 'requestingPermission' | 'subscribing'>('idle');
  const { toast } = useToast();

  useEffect(() => setMounted(true), []);

  async function handleRequestPermissionAndSubscribe() {
    if (status !== 'idle') {
      toast({ title: 'Please wait', description: 'Request in progress.', variant: 'destructive' });
      return;
    }

    if (!isConnected) {
      toast({
        title: 'Wallet not connected',
        description: 'Please connect your wallet.',
        variant: 'destructive',
      });
      return;
    }
    if (!isMetaMask || !erc7715WalletClient) {
      toast({
        title: 'MetaMask Required',
        description: 'EIP-7715 requires MetaMask and a compatible client.',
        variant: 'destructive',
      });
      return;
    }
    if (!eoaAddress) {
      toast({
        title: 'EOA Address Missing',
        description: 'Cannot identify your wallet address.',
        variant: 'destructive',
      });
      return;
    }
    if (!productTokenId) {
      toast({
        title: 'Missing Product Token ID',
        description: 'Product token ID is required.',
        variant: 'destructive',
      });
      return;
    }
    if (requiredChainId === undefined) {
      toast({
        title: 'Network Info Missing',
        description: 'Required network information is missing.',
        variant: 'destructive',
      });
      return;
    }
    if (walletChainId !== requiredChainId) {
      toast({
        title: 'Incorrect Network',
        description: `Please switch to the correct network (ID: ${requiredChainId}) in MetaMask.`,
        variant: 'destructive',
      });
      return;
    }
    if (!tokenAddress || !tokenAmount || tokenAmount <= BigInt(0)) {
      toast({
        title: 'Token Info Invalid',
        description: 'Valid token address and amount are required.',
        variant: 'destructive',
      });
      return;
    }

    try {
      setStatus('requestingPermission');
      const delegateAddress = await getCypheraDelegateAddress(envConfig.delegateAddress);
      const currentTime = Math.floor(Date.now() / 1000);
      const expiry = currentTime + 60 * 60 * 24 * 7; // 1 week from now for the permission itself
      const periodInSeconds = getIntervalInSeconds(productPrice);

      // Guard against invalid configuration for recurring payments
      if (productPrice?.interval_type && periodInSeconds <= 0) {
        toast({
          title: 'Configuration Error',
          description:
            'Invalid subscription interval for permissions (period is zero or negative).',
          variant: 'destructive',
        });
        setStatus('idle');
        return;
      }

      // Ensure tokenAmount is valid
      if (!tokenAmount || tokenAmount <= BigInt(0)) {
        toast({
          title: 'Token Info Invalid',
          description: 'Valid token amount is required.',
          variant: 'destructive',
        });
        setStatus('idle');
        return;
      }

      let permissionDetails;
      let dynamicJustification;
      const isNativeEth = tokenSymbol === 'ETH'; // Assuming 'ETH' for native on relevant chains like Base Sepolia

      if (isNativeEth) {
        if (productPrice?.interval_type && periodInSeconds > 0) {
          // Native token and recurring subscription
          const flowRateBigInt = tokenAmount / BigInt(periodInSeconds);
          if (flowRateBigInt <= BigInt(0)) {
            toast({
              title: 'Calculation Error',
              description:
                'Flow rate for stream would be zero or negative based on token amount and period.',
              variant: 'destructive',
            });
            setStatus('idle');
            return;
          }
          const calculatedMaxAmount = flowRateBigInt * BigInt(expiry - currentTime);

          permissionDetails = {
            type: 'native-token-transfer' as const,
            isAdjustmentAllowed: false, // As per docs, can be true
            data: {
              initialAmount: tokenAmount.toString(),
              amountPerSecond: flowRateBigInt.toString(),
              maxAmount: calculatedMaxAmount.toString(),
              startTime: currentTime.toString(),
              justification: `Native token stream for ${productName || 'Subscription'}. Rate: ${flowRateBigInt.toString()} ${tokenSymbol}/sec.`, // Justification specific to the stream data
            },
          };
          // Top-level justification for the overall permission item
          dynamicJustification = `Grant permission for a native token stream for ${productName || 'Subscription'}. First period cost: ${tokenAmount.toString()} ${tokenSymbol}.`;
        } else {
          // Native token but not a recurring stream (e.g., one-time payment)
          toast({
            title: 'Unsupported Permission',
            description:
              'Native one-time payments are not configured for stream permissions. Please use an ERC20 token or ensure product is recurring.',
            variant: 'destructive',
          });
          setStatus('idle');
          return;
        }
      } else if (tokenAddress) {
        // ERC20 token
        permissionDetails = {
          type: 'erc20-token-transfer' as const,
          isAdjustmentAllowed: false, // Adding for consistency
          data: {
            contractAddress: tokenAddress,
            to: delegateAddress,
            amount: tokenAmount.toString(),
            justification:
              `Token transfer for ${productName || 'Subscription'}. Amount: ${tokenAmount.toString()} ${tokenSymbol}.` +
              (productPrice?.interval_type
                ? ` This covers the first ${productPrice.interval_count || 1} ${productPrice.interval_type} period.`
                : ''),
          },
        };
        // A more generic top-level justification
        dynamicJustification = `Requesting permission to transfer ${tokenSymbol || 'tokens'} for ${productName || 'product'}.`;
      } else {
        // Neither native stream conditions nor ERC20 transfer conditions met
        toast({
          title: 'Configuration Error',
          description:
            'Could not determine permission. Missing token address for non-ETH token or other misconfiguration.',
          variant: 'destructive',
        });
        setStatus('idle');
        return;
      }

      const permissionsToRequest = [
        {
          chainId: `0x${requiredChainId.toString(16)}`, // Ensure chainId is hex string as per some docs
          expiry,
          signer: {
            type: 'account' as const,
            data: {
              address: eoaAddress,
            },
          },
          justification: dynamicJustification,
          permission: permissionDetails,
        },
      ];

      console.log(
        '[DEBUG DelegationButton] Permissions to Request:',
        JSON.stringify(permissionsToRequest, null, 2)
      );

      console.log('--------------------------------');
      console.log('eoaAddress', eoaAddress);
      console.log('erc7715WalletClient', erc7715WalletClient);

      // @ts-expect-error grantPermissions is dynamically added by the extension
      const grantedPermissions = await erc7715WalletClient.grantPermissions(permissionsToRequest);

      const grantedJson = JSON.stringify(grantedPermissions, null, 2);
      console.log(
        `[DEBUG DelegationButton] Granted Permissions (${permissionDetails.type}):`,
        grantedJson
      );
      setGrantedPermissionsJson(grantedJson);

      setStatus('subscribing');
      const subscribeRequest = {
        subscriber_address: eoaAddress,
        product_token_id: productTokenId,
        granted_permissions: grantedPermissions,
        token_amount: tokenAmount.toString(),
      };

      const response = await fetch(`/api/public/prices/${priceId}/subscribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(subscribeRequest, (_, value) =>
          typeof value === 'bigint' ? value.toString() : value
        ),
      });

      const result = await response.json();
      if (!result.success)
        throw new Error(result.message || 'Failed to create subscription via API');

      setSubscriptionSuccessful(true);
      toast({
        title: 'Subscription Successful!',
        description: 'Your subscription has been activated.',
      });
    } catch (error) {
      console.error('[DEBUG DelegationButton] Permission/Subscription error:', error);
      const errMsg = error instanceof Error ? error.message : 'An unexpected error occurred.';
      if (
        errMsg.toLowerCase().includes('user rejected') ||
        errMsg.toLowerCase().includes('denied') ||
        errMsg.toLowerCase().includes('failed to grant permissions')
      ) {
        toast({
          title: 'Permission Request Failed',
          description:
            'Could not get the required permissions from your wallet. Please check your wallet and try again. See console for details.',
          variant: 'destructive',
        });
      } else {
        toast({ title: 'Subscription Failed', description: errMsg, variant: 'destructive' });
      }
      setSubscriptionSuccessful(false);
    } finally {
      if (grantedPermissionsJson || !subscriptionSuccessful) {
        setShowPermissionResultDialog(true);
      }
      setStatus('idle');
    }
  }

  const buttonText = !isConnected
    ? 'Connect Wallet'
    : !isMetaMask
      ? 'MetaMask Required'
      : !isWalletCompatible
        ? 'Wallet Not Compatible'
        : isLoadingPermissionsWallet
          ? 'Loading Wallet Info...'
          : 'Subscribe with Permission';

  const getTooltipText = () => {
    if (!isConnected) return 'Connect your wallet to subscribe.';
    if (!isMetaMask) return 'MetaMask is required to grant permissions.';
    if (!isWalletCompatible) return 'Your wallet may not support the required features.';
    if (isLoadingPermissionsWallet) return 'Checking wallet capabilities...';
    if (!eoaAddress || !erc7715WalletClient) return 'Permissions client not ready.';
    if (status === 'requestingPermission') return 'Waiting for permission from MetaMask...';
    if (status === 'subscribing') return 'Submitting subscription to server...';
    return 'Grant permission and subscribe to product.';
  };

  return (
    <>
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex space-x-2 w-full">
              <Button
                onClick={handleRequestPermissionAndSubscribe}
                disabled={
                  disabled ||
                  status !== 'idle' ||
                  !isConnected ||
                  !isMetaMask ||
                  !erc7715WalletClient ||
                  isLoadingPermissionsWallet
                }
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
                      {status === 'requestingPermission'
                        ? 'Requesting Permission...'
                        : 'Subscribing...'}
                    </span>
                  </>
                ) : (
                  <span suppressHydrationWarning>{buttonText}</span>
                )}
              </Button>
            </div>
          </TooltipTrigger>
          <TooltipContent>
            <p>{getTooltipText()}</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

      {(grantedPermissionsJson ||
        (status === 'idle' && !subscriptionSuccessful && showPermissionResultDialog)) && (
        <Dialog open={showPermissionResultDialog} onOpenChange={setShowPermissionResultDialog}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>
                {subscriptionSuccessful ? 'Subscription Successful' : 'Permission Request Details'}
              </DialogTitle>
              <DialogDescription>
                {subscriptionSuccessful
                  ? 'Your product subscription has been activated.'
                  : 'Details of the permission data sent to your wallet. If the request failed, this data may help in diagnosing the issue.'}
                {!subscriptionSuccessful &&
                  grantedPermissionsJson &&
                  ' You can copy this for your records.'}
              </DialogDescription>
            </DialogHeader>
            {grantedPermissionsJson && (
              <div className="flex flex-col space-y-4 mt-4">
                <div className="bg-muted p-4 rounded-md overflow-auto max-h-60">
                  <pre className="text-xs whitespace-pre-wrap break-all">
                    {grantedPermissionsJson}
                  </pre>
                </div>
                <Button
                  onClick={() => {
                    navigator.clipboard.writeText(grantedPermissionsJson);
                    toast({ title: 'Copied', description: 'Permission data copied to clipboard.' });
                  }}
                >
                  Copy Permission Data
                </Button>
              </div>
            )}
            {!grantedPermissionsJson && !subscriptionSuccessful && status === 'idle' && (
              <div className="text-sm text-muted-foreground mt-4">
                The permission request to your wallet failed or was rejected. Please check your
                wallet and the browser console for more details.
              </div>
            )}
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
