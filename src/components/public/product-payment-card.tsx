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
import { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { Loader2, AlertTriangle, Copy, Check, ExternalLink, RefreshCw } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { DelegationButton } from '@/components/public/delegation-button';
import { useSmartAccount } from '@/lib/web3/hooks/useSmartAccount';
import { useTokenBalance } from '@/lib/web3/hooks/useTokenBalance';
import dynamic from 'next/dynamic';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { formatEther } from 'viem';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useUSDCBalance } from '@/lib/web3/hooks/useUSDCBalance';
import { formatDistanceToNow } from 'date-fns';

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

interface PaymentOption {
  id: string;
  network: {
    id: string;
    name: string;
    chainId: number;
  };
  token: {
    id: string;
    address: string;
    symbol: string;
    name: string;
    image_url: string;
  };
  price: number;
  currency: string;
  interval?: string;
  interval_count?: number;
}

interface ProductPaymentCardProps {
  product: {
    id: string;
    name: string;
    description?: string;
    price?: string | number;
    network?: string;
    interval?: string;
    interval_count?: number;
    paymentOptions?: PaymentOption[];
  };
}

export function ProductPaymentCard({ product }: ProductPaymentCardProps) {
  const { isConnected } = useAccount();
  const {
    smartAccountAddress,
    isCreatingSmartAccount,
    isWalletCompatible,
    isMetaMask,
    createSmartAccount,
  } = useSmartAccount();
  const {
    formattedBalance,
    isLoading: isLoadingBalance,
    isRequestingFaucet,
    requestFaucet,
    refetch: refetchBalance,
    canRequestFaucet,
    lastFaucetRequest,
    timeUntilNextRequest,
  } = useUSDCBalance(smartAccountAddress || undefined);

  // We keep the hook call but don't use its return values
  useTokenBalance(smartAccountAddress || undefined);

  const [isCopied, setIsCopied] = useState(false);
  const { toast } = useToast();

  // Add state to handle hydration
  const [isMounted, setIsMounted] = useState(false);

  // Set isMounted to true once component mounts
  useEffect(() => {
    setIsMounted(true);
  }, []);

  const currency = product.paymentOptions?.[0]?.currency || 'ETH';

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
      const priceValue =
        typeof product.price === 'number' ? product.price.toFixed(2) : product.price;
      return `${priceValue} ${currency}`;
    }
  };

  const formatInterval = () => {
    // First check product.interval
    const interval = product.interval || product.paymentOptions?.[0]?.interval;
    const count = product.interval_count || product.paymentOptions?.[0]?.interval_count || 1;

    if (!interval) return 'One-time payment';

    // Format the interval in a user-friendly way
    const intervalLower = interval.toLowerCase();

    // Special case for 5mins interval
    if (intervalLower === '5mins') {
      if (count === 1) {
        return 'Every 5 minutes';
      } else {
        return `${count} billing periods (5 min each)`;
      }
    }

    // Special case for 1min interval
    if (intervalLower === '1min') {
      if (count === 1) {
        return 'Every minute';
      } else {
        return `${count} billing periods (1 min each)`;
      }
    }

    // Handle other interval types
    if (count === 1) {
      // For single interval periods
      if (intervalLower === 'day' || intervalLower === 'daily') return 'Daily';
      if (intervalLower === 'week' || intervalLower === 'weekly') return 'Weekly';
      if (intervalLower === 'month' || intervalLower === 'monthly') return 'Monthly';
      if (intervalLower === 'year' || intervalLower === 'yearly') return 'Yearly';
      return intervalLower;
    } else {
      // For multiple interval periods
      if (intervalLower === 'day' || intervalLower === 'daily') return `${count} days`;
      if (intervalLower === 'week' || intervalLower === 'weekly') return `${count} weeks`;
      if (intervalLower === 'month' || intervalLower === 'monthly') return `${count} months`;
      if (intervalLower === 'year' || intervalLower === 'yearly') return `${count} years`;
      return `${count} ${intervalLower} periods`;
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

  const getExplorerUrl = (address: string | null) => {
    if (!address) return '';
    // Using Sepolia explorer as default
    return `https://sepolia.etherscan.io/address/${address}`;
  };

  // Format time until next request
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

  // Get network name from product
  const getNetworkName = () => {
    // Always return Ethereum Sepolia for clarity
    return 'Ethereum Sepolia';
  };

  // Get token symbol from product
  const getTokenSymbol = () => {
    // Return the token symbol from the first payment option if available
    return product.paymentOptions?.[0]?.token?.symbol || 'USDC';
  };

  // If not mounted yet, render a simplified version for SSR
  if (!isMounted) {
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
                {getNetworkName()}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <div className="font-medium">Token</div>
              <Badge variant="outline" className="font-normal bg-muted/50">
                {getTokenSymbol()}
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
              {getNetworkName()}
            </Badge>
          </div>
          <div className="flex items-center justify-between">
            <div className="font-medium">Token</div>
            <Badge variant="outline" className="font-normal bg-muted/50">
              {getTokenSymbol()}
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
                      href={getExplorerUrl(smartAccountAddress)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex"
                    >
                      <Button variant="ghost" size="icon" className="h-6 w-6">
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
                          {smartAccountAddress}
                        </span>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p suppressHydrationWarning>{smartAccountAddress}</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
              </div>

              {/* Single Balance Card */}
              <div className="rounded-md border bg-muted/50 p-4">
                {/* USDC Balance */}
                <div className="mb-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="text-sm font-medium">USDC Balance:</div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      onClick={() => refetchBalance()}
                      disabled={isLoadingBalance}
                      title="Refresh USDC balance"
                    >
                      <ClientOnlyIcon
                        icon={RefreshCw}
                        className={`h-3 w-3 ${isLoadingBalance ? 'animate-spin' : ''}`}
                      />
                    </Button>
                  </div>
                  <div className="text-xl font-bold" suppressHydrationWarning>
                    {formattedBalance} USDC
                  </div>
                </div>

                <Separator className="my-4" />

                {/* Faucet Request Button */}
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
                      disabled={!smartAccountAddress}
                    >
                      Request USDC from Faucet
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
      <CardFooter className="w-full">
        {isConnected && smartAccountAddress && (
          <div className="w-full">
            <DelegationButton
              disabled={isCreatingSmartAccount}
              productId={product.id}
              productTokenId={product.paymentOptions?.[0]?.id}
            />
          </div>
        )}

        {isConnected && !smartAccountAddress && !isCreatingSmartAccount && (
          <div className="w-full">
            <Button
              onClick={createSmartAccount}
              className="w-full py-6 text-base"
              disabled={!isWalletCompatible || !isMetaMask}
            >
              Connect Smart Account
            </Button>
          </div>
        )}
      </CardFooter>
    </Card>
  );
}
