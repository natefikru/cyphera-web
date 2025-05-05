'use client';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from '@/components/ui/card';
import { useAccount } from 'wagmi';
import { Button } from '@/components/ui/button';
import { useState, useEffect, useMemo } from 'react';
import { cn } from '@/lib/utils';
import { Loader2, AlertTriangle, Copy, Check, ExternalLink, RefreshCw } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { DelegationButton } from '@/components/public/delegation-button';
import { useSmartAccount } from '@/lib/web3/hooks/useSmartAccount';
import { useTokenBalance } from '@/lib/web3/hooks/useTokenBalance';
import dynamic from 'next/dynamic';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { formatEther, type Address } from 'viem';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useUSDCBalance } from '@/lib/web3/hooks/useUSDCBalance';
import { formatDistanceToNow } from 'date-fns';
import { PublicProduct } from '@/services/cyphera-api/public';
import { useNetworkContext } from '@/contexts/network-context';
import { generateExplorerLink } from '@/lib/utils/explorers';
import { formatAddress } from '@/lib/utils/circle';
import { Skeleton } from '@/components/ui/skeleton';
// Dynamically import the ConnectWalletButton with SSR disabled
const ConnectWalletButton = dynamic(
  () => import('@/components/public/connect-wallet-button').then((mod) => mod.ConnectWalletButton),
  { ssr: false }
);

// Client-only icon component to prevent hydration mismatches
function ClientOnlyIcon({ icon: Icon, ...props }: { icon: any; [key: string]: any }) {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) {
    return <span className={cn('inline-block', props.className)} />;
  }

  return <Icon {...props} />;
}
interface ProductPaymentCardProps {
  product: PublicProduct;
}

export function ProductPaymentCard({ product }: ProductPaymentCardProps) {
  const { isConnected, address } = useAccount();
  const {
    smartAccountAddress,
    isCreatingSmartAccount,
    isWalletCompatible,
    isMetaMask,
    createSmartAccount,
  } = useSmartAccount();
  const {
    formattedBalance: usdcFormattedBalance,
    isLoading: isLoadingUSDC,
    isRequestingFaucet,
    requestFaucet,
    refetch: refetchUSDC,
    canRequestFaucet,
    lastFaucetRequest,
    timeUntilNextRequest,
    usdcAddress,
  } = useUSDCBalance(address);

  // Step 6: Update Token Balance Hook
  const primaryTokenAddress = useMemo(
    () => product.paymentOptions?.[0]?.token?.address as Address | undefined,
    [product.paymentOptions]
  );

  const {
    formattedBalance: primaryTokenBalance,
    tokenSymbol: primaryTokenSymbol,
    isLoading: isLoadingPrimaryToken,
    refetch: refetchPrimaryToken,
    error: primaryTokenError,
  } = useTokenBalance({ userAddress: address, tokenAddress: primaryTokenAddress });

  // Network Context Integration
  const { networks, currentNetwork, switchChainAsync, isSwitchingNetwork } = useNetworkContext();

  // Step 7: Network Check & Switching Logic
  const requiredChainId = useMemo(() => {
    const chainIdStr = product.paymentOptions?.[0]?.network?.chainId;
    return chainIdStr ? parseInt(String(chainIdStr), 10) : undefined;
  }, [product.paymentOptions]);

  const isCorrectNetwork = useMemo(() => {
    if (requiredChainId === undefined || !currentNetwork) return false;
    return currentNetwork.chain_id === requiredChainId;
  }, [currentNetwork, requiredChainId]);

  const handleSwitchNetwork = async () => {
    if (requiredChainId === undefined || !switchChainAsync) {
      toast({
        title: 'Error',
        description: 'Cannot determine required network or switch function unavailable.',
        variant: 'destructive',
      });
      return;
    }
    try {
      await switchChainAsync({ chainId: requiredChainId });
      toast({
        title: 'Network Switch Initialized',
        description: 'Please confirm the switch in your wallet.',
      });
    } catch (error) {
      // Catch errors from switchChainAsync
      console.error('Failed to switch network:', error);
      // Wagmi/MetaMask usually shows its own errors, but we can add a fallback.
      toast({
        title: 'Network Switch Failed',
        description: 'Please try switching networks manually in your wallet.',
        variant: 'destructive',
      });
    }
  };

  const [isCopied, setIsCopied] = useState(false);
  const { toast } = useToast();
  const [isMounted, setIsMounted] = useState(false);

  // Set isMounted to true once component mounts
  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Step 2: Identify Primary Payment Option
  const primaryPaymentOption = useMemo(() => product.paymentOptions?.[0], [product.paymentOptions]);

  // Step 4: Update Smart Account Explorer Link
  const smartAccountExplorerLink = useMemo(() => {
    return generateExplorerLink(
      networks,
      currentNetwork?.chain_id, // Use wallet's connected chain ID
      'address',
      smartAccountAddress // The address to link to
    );
  }, [networks, currentNetwork, smartAccountAddress]);

  const formatPrice = () => {
    if (typeof product.price === 'string') {
      try {
        const etherValue = formatEther(BigInt(product.price));
        return `${parseFloat(etherValue).toFixed(2)} ETH`;
      } catch (error) {
        console.error('Error formatting price as BigInt:', error);
        return `${product.price} ETH`;
      }
    } else {
      const priceSymbol = primaryPaymentOption?.token?.symbol || 'USD';
      const priceValue =
        typeof product.price === 'number' ? product.price.toFixed(2) : product.price;
      return `${priceValue} ${priceSymbol}`;
    }
  };

  const formatInterval = () => {
    // First check product.interval
    const interval = product.interval || product.paymentOptions?.[0]?.interval;
    const count = product.interval_count || product.paymentOptions?.[0]?.interval_count || 1;

    if (!interval) return 'One-time payment';

    // Format the interval in a user-friendly way
    const intervalLower = interval.toLowerCase();

    // Handle all interval types according to INTERVAL_TYPES
    switch (intervalLower) {
      case '1min':
        return count === 1 ? 'Every minute' : `Every ${count} minutes`;
      case '5mins':
        return count === 1 ? 'Every 5 minutes' : `Every ${count * 5} minutes`;
      case 'daily':
        return count === 1 ? 'Daily' : `Every ${count} days`;
      case 'week':
        return count === 1 ? 'Weekly' : `Every ${count} weeks`;
      case 'month':
        return count === 1 ? 'Monthly' : `Every ${count} months`;
      case 'year':
        return count === 1 ? 'Yearly' : `Every ${count} years`;
      default:
        return `Every ${count} ${intervalLower}`;
    }
  };

  const copyToClipboard = (text: string) => {
    if (!text) return;

    navigator.clipboard
      .writeText(text)
      .then(() => {
        setIsCopied(true);
        toast({
          title: 'Address Copied',
          description: 'Smart account address copied to clipboard',
        });
        setTimeout(() => setIsCopied(false), 2000);
      })
      .catch((err) => {
        console.error('Failed to copy: ', err);
        toast({
          title: 'Copy Failed',
          description: 'Could not copy address to clipboard',
          variant: 'destructive',
        });
      });
  };

  const formatTimeRemaining = () => {
    if (!timeUntilNextRequest) return null;

    const minutes = Math.floor(timeUntilNextRequest / (60 * 1000));
    const seconds = Math.floor((timeUntilNextRequest % (60 * 1000)) / 1000);

    return `${minutes}m ${seconds}s`;
  };

  const handleRequestFaucet = async () => {
    if (!smartAccountAddress) return;
    await requestFaucet(smartAccountAddress);
  };

  // If not mounted yet, render a simplified version for SSR
  if (!isMounted) {
    // Derive primary option for SSR display (won't have hooks)
    const ssrPrimaryOption = product.paymentOptions?.[0];
    return (
      <Card className="w-full max-w-md mx-auto">
        <CardHeader>
          <CardTitle>Complete your purchase</CardTitle>
          <CardDescription>Choose your preferred payment method</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4 py-4">
            <div className="flex items-center justify-between">
              <div className="font-medium">Product</div>
              <div className="font-medium">{product.name}</div>
            </div>
            <div className="flex items-center justify-between">
              <div className="font-medium">Price</div>
              <div className="font-medium">{formatPrice()}</div>
            </div>
            {product.interval || (product.paymentOptions && product.paymentOptions[0]?.interval) ? (
              <div className="flex items-center justify-between">
                <div className="font-medium">Subscription</div>
                <Badge variant="secondary" className="font-normal px-3 py-1">
                  {formatInterval()}
                </Badge>
              </div>
            ) : (
              <div className="flex items-center justify-between">
                <div className="font-medium">Payment Type</div>
                <Badge variant="outline" className="font-normal px-3 py-1">
                  One-time payment
                </Badge>
              </div>
            )}
            <div className="flex items-center justify-between">
              <div className="font-medium">Network</div>
              <Badge variant="outline" className="font-normal bg-muted/50">
                {ssrPrimaryOption?.network?.name || 'N/A'}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <div className="font-medium">Token</div>
              <Badge variant="outline" className="font-normal bg-muted/50">
                {ssrPrimaryOption?.token?.symbol || 'N/A'}
              </Badge>
            </div>

            <Separator className="my-4" />

            <div className="space-y-4">
              <div className="text-sm text-muted-foreground">
                Connect your wallet to continue with the purchase.
              </div>
            </div>
          </div>
        </CardContent>
        <CardFooter className="flex justify-center">{/* No buttons in SSR version */}</CardFooter>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle>Complete your purchase</CardTitle>
        <CardDescription></CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4 py-4">
          <div className="flex items-center justify-between">
            <div className="font-medium">Product</div>
            <div className="font-medium">{product.name}</div>
          </div>
          <div className="flex items-center justify-between">
            <div className="font-medium">Price</div>
            <div className="font-medium">{formatPrice()}</div>
          </div>
          {product.interval || (product.paymentOptions && product.paymentOptions[0]?.interval) ? (
            <div className="flex items-center justify-between">
              <div className="font-medium">Subscription</div>
              <Badge variant="secondary" className="font-normal px-3 py-1">
                {formatInterval()}
              </Badge>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <div className="font-medium">Payment Type</div>
              <Badge variant="outline" className="font-normal px-3 py-1">
                One-time payment
              </Badge>
            </div>
          )}
          <div className="flex items-center justify-between">
            <div className="font-medium">Network</div>
            <Badge variant="outline" className="font-normal bg-muted/50">
              {primaryPaymentOption?.network?.name || 'N/A'}
            </Badge>
          </div>
          <div className="flex items-center justify-between">
            <div className="font-medium">Token</div>
            <Badge variant="outline" className="font-normal bg-muted/50">
              {primaryPaymentOption?.token?.symbol || 'N/A'}
            </Badge>
          </div>

          <Separator className="my-4" />

          {!isConnected ? (
            <div className="space-y-4">
              <div className="w-full">
                <ConnectWalletButton />
              </div>
            </div>
          ) : !isMetaMask ? (
            <div className="flex items-center space-x-2 rounded-md border p-4">
              <ClientOnlyIcon icon={AlertTriangle} className="h-5 w-5 text-amber-500" />
              <div className="text-sm">
                <p>MetaMask is required for smart account creation and delegation.</p>
                <p>Please connect with MetaMask to continue.</p>
              </div>
            </div>
          ) : !isWalletCompatible ? (
            <div className="flex items-center space-x-2 rounded-md border p-4">
              <ClientOnlyIcon icon={AlertTriangle} className="h-5 w-5 text-amber-500" />
              <div className="text-sm">
                <p>
                  Your wallet does not support message signing, which is required for smart account
                  creation and delegation.
                </p>
                <p>This may happen with hardware wallets or certain wallet types.</p>
              </div>
            </div>
          ) : !smartAccountAddress && !isCreatingSmartAccount ? (
            <div className="space-y-4">
              <div className="text-sm text-muted-foreground">
                A smart account is required to subscribe to the product.
              </div>
              <Button onClick={createSmartAccount} className="w-full py-6 text-base">
                Connect Smart Account
              </Button>
            </div>
          ) : isCreatingSmartAccount ? (
            <div className="flex items-center justify-center space-x-2 py-2">
              <span className="mr-2 h-4 w-4">
                {isMounted && <ClientOnlyIcon icon={Loader2} className="animate-spin" />}
              </span>
              Creating Smart Account...
            </div>
          ) : (
            <div className="space-y-4">
              <div className="text-sm text-muted-foreground">
                Your smart account has been created. You can now Subscribe to the product.
              </div>

              <div className="rounded-md border bg-muted/50 p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-sm font-medium">Smart Account:</div>
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      onClick={() => copyToClipboard(smartAccountAddress || '')}
                    >
                      {isCopied ? (
                        <ClientOnlyIcon icon={Check} className="h-3 w-3 text-green-500" />
                      ) : (
                        <ClientOnlyIcon icon={Copy} className="h-3 w-3" />
                      )}
                    </Button>

                    <a
                      href={smartAccountExplorerLink || '#'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={cn(
                        'inline-flex',
                        !smartAccountExplorerLink && 'opacity-50 cursor-not-allowed'
                      )}
                      title={
                        smartAccountExplorerLink ? 'View on explorer' : 'Explorer link unavailable'
                      }
                    >
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        disabled={!smartAccountExplorerLink}
                      >
                        <ClientOnlyIcon icon={ExternalLink} className="h-3 w-3" />
                      </Button>
                    </a>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span
                          className="font-mono text-sm truncate max-w-[200px]"
                          suppressHydrationWarning
                        >
                          {/* No smart account address in SSR version */}
                        </span>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p suppressHydrationWarning>
                          {/* No smart account address in SSR version */}
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
              </div>

              {/* Combined Balance Card */}
              <div className="rounded-md border bg-muted/50 p-4 space-y-3">
                {/* USDC Balance */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <div className="text-sm font-medium flex items-center">
                      USDC Balance
                      {usdcAddress && (
                        <Badge variant="secondary" className="ml-2 text-xs font-normal">
                          {formatAddress(usdcAddress, 4, 4)}
                        </Badge>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      onClick={() => refetchUSDC()}
                      disabled={isLoadingUSDC}
                      title="Refresh USDC balance"
                    >
                      <ClientOnlyIcon
                        icon={RefreshCw}
                        className={`h-3 w-3 ${isLoadingUSDC ? 'animate-spin' : ''}`}
                      />
                    </Button>
                  </div>
                  <div className="text-lg font-semibold" suppressHydrationWarning>
                    {isLoadingUSDC ? (
                      <Skeleton className="h-6 w-24" />
                    ) : (
                      `${usdcFormattedBalance} USDC`
                    )}
                  </div>
                </div>

                {/* Primary Product Token Balance */}
                {primaryTokenAddress && (
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <div className="text-sm font-medium flex items-center">
                        {primaryTokenSymbol || 'Token'} Balance
                        <Badge variant="secondary" className="ml-2 text-xs font-normal">
                          {formatAddress(primaryTokenAddress, 4, 4)}
                        </Badge>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        onClick={() => refetchPrimaryToken()}
                        disabled={isLoadingPrimaryToken}
                        title={`Refresh ${primaryTokenSymbol || 'Token'} balance`}
                      >
                        <ClientOnlyIcon
                          icon={RefreshCw}
                          className={`h-3 w-3 ${isLoadingPrimaryToken ? 'animate-spin' : ''}`}
                        />
                      </Button>
                    </div>
                    {primaryTokenError ? (
                      <div className="text-xs text-red-500">Error loading balance</div>
                    ) : (
                      <div className="text-lg font-semibold" suppressHydrationWarning>
                        {isLoadingPrimaryToken ? (
                          <Skeleton className="h-6 w-24" />
                        ) : (
                          `${primaryTokenBalance} ${primaryTokenSymbol || 'Tokens'}`
                        )}
                      </div>
                    )}
                  </div>
                )}

                <Separator />

                {/* Faucet Request Button (conditional based on network/token?) */}
                {/* TODO: Re-evaluate faucet logic - should it work for the product token? */}
                <div>
                  {isRequestingFaucet ? (
                    <Button size="sm" className="w-full" disabled={true}>
                      <ClientOnlyIcon icon={Loader2} className="mr-2 h-3 w-3 animate-spin" />
                      Requesting USDC...
                    </Button>
                  ) : canRequestFaucet ? (
                    <Button
                      size="sm"
                      className="w-full"
                      onClick={handleRequestFaucet}
                      disabled={!smartAccountAddress} // Maybe also check if currentNetwork is testnet?
                    >
                      Request Testnet USDC
                    </Button>
                  ) : null}

                  {lastFaucetRequest && (
                    <div
                      className="text-xs text-muted-foreground text-center mt-2"
                      suppressHydrationWarning
                    >
                      {!canRequestFaucet && timeUntilNextRequest ? (
                        <>
                          Available again in{' '}
                          <span suppressHydrationWarning>{formatTimeRemaining()}</span>
                        </>
                      ) : (
                        <>
                          Last request:{' '}
                          {formatDistanceToNow(lastFaucetRequest, { addSuffix: true })}
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </CardContent>
      <CardFooter className="w-full flex flex-col items-center gap-2 pt-4">
        {/* === Action Button Logic === */}
        {isConnected && smartAccountAddress && isCorrectNetwork && (
          // Correct network: Show Delegation Button
          <DelegationButton
            disabled={isCreatingSmartAccount || isSwitchingNetwork} // Disable if switching
            productId={product.id}
            productTokenId={primaryPaymentOption?.id}
            requiredChainId={requiredChainId} // Pass the requiredChainId
          />
        )}

        {isConnected && smartAccountAddress && !isCorrectNetwork && (
          // Wrong network: Show Switch Button
          <Button
            onClick={handleSwitchNetwork}
            disabled={isSwitchingNetwork || requiredChainId === undefined}
            className="w-full py-6 text-base"
          >
            {isSwitchingNetwork ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Switching Network...
              </>
            ) : (
              `Switch to ${primaryPaymentOption?.network?.name || 'Required Network'}`
            )}
          </Button>
        )}

        {isConnected && !smartAccountAddress && !isCreatingSmartAccount && (
          // Not yet created smart account: Show Connect Smart Account Button
          <Button
            onClick={createSmartAccount}
            className="w-full py-6 text-base"
            disabled={!isWalletCompatible || !isMetaMask}
          >
            Connect Smart Account
          </Button>
        )}

        {!isConnected && (
          // Not connected: Show Connect Wallet Button (rendered inside CardContent above)
          // Optionally add a message here if needed, or rely on the button above.
          <div className="text-sm text-muted-foreground">Connect wallet to proceed</div>
        )}
        {/* === End Action Button Logic === */}
      </CardFooter>
    </Card>
  );
}
