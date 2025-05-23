'use client';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from '@/components/ui/card';
import { useAccount, useBalance, useChainId } from 'wagmi';
import { Button } from '@/components/ui/button';
import { useState, useEffect, useMemo } from 'react';
import { cn } from '@/lib/utils';
import { Loader2, AlertTriangle, Copy, Check, ExternalLink, RefreshCw } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { DelegationButton } from '@/components/public/delegation-button';
import { useSmartAccount } from '@/lib/web3/hooks/useWalletPermissions';
import { useTokenBalance } from '@/lib/web3/hooks/useTokenBalance';
import dynamic from 'next/dynamic';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { type Address, parseUnits, formatUnits } from 'viem';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useUSDCBalance } from '@/lib/web3/hooks/useUSDCBalance';
import { formatDistanceToNow } from 'date-fns';
import { useNetworkContext } from '@/contexts/network-context';
import { generateExplorerLink } from '@/lib/utils/explorers';
import { formatAddress } from '@/lib/utils/circle';
import { Skeleton } from '@/components/ui/skeleton';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import type { TokenQuoteResponse, TokenQuotePayload } from '@/types/token';
import { PublicProductResponse } from '@/types/product';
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
  product: PublicProductResponse;
}

export function ProductPaymentCard({ product }: ProductPaymentCardProps) {
  // Log props on entry

  // --- State Declarations (Moved near top) ---
  const [isCopied, setIsCopied] = useState(false);
  const { toast } = useToast();
  const [isMounted, setIsMounted] = useState(false);
  const [selectedOptionIndex, setSelectedOptionIndex] = useState<number>(0);
  const [selectedProductTokenId, setSelectedProductTokenId] = useState<string | undefined>(
    product.product_tokens?.[0]?.product_token_id
  );
  const [amountInSelectedToken, setAmountInSelectedToken] = useState<string | null>(null);
  const [amountBigInt, setAmountBigInt] = useState<bigint | null>(null);
  const [isFetchingPrice, setIsFetchingPrice] = useState(false);
  const [priceError, setPriceError] = useState<string | null>(null);

  // --- Hooks ---
  const { isConnected } = useAccount();
  const connectedChainId = useChainId();
  const {
    smartAccountAddress,
    isCreatingSmartAccount,
    isSmartAccountDeployed,
    isCheckingDeployment,
    isDeployingSmartAccount,
    isWalletCompatible,
    isMetaMask,
    createSmartAccount,
    deploySmartAccount,
  } = useSmartAccount();
  const {
    isRequestingFaucet,
    requestFaucet,
    canRequestFaucet,
    lastFaucetRequest,
    timeUntilNextRequest,
  } = useUSDCBalance(smartAccountAddress ?? undefined);

  // Derive selected payment option from state
  const selectedProductToken = useMemo(() => {
    // Reset price states when option changes before deriving
    setAmountInSelectedToken(null);
    setAmountBigInt(null);
    setPriceError(null);
    setIsFetchingPrice(false);
    const option = product.product_tokens?.[selectedOptionIndex];

    // Log whenever the selected payment option changes
    console.debug('[DEBUG ProductPaymentCard] Payment option selected:', {
      index: selectedOptionIndex,
      id: option?.product_token_id,
      network: option?.network_name,
      chainId: option?.network_chain_id,
      token: option?.token_symbol,
    });

    return option;
  }, [product.product_tokens, selectedOptionIndex]);

  // Determine if the selected token is native *before* calling hooks that depend on it
  const isSelectedTokenNative = useMemo(
    () => selectedProductToken?.token_symbol === 'ETH',
    [selectedProductToken]
  );

  // --- Hook for Selected Payment Option (ERC20 Tokens) ---
  const {
    formattedBalance: selectedTokenBalance,
    tokenSymbol: selectedTokenSymbol,
    isLoading: isLoadingSelectedToken,
    refetch: refetchSelectedToken,
    error: selectedTokenError,
  } = useTokenBalance({
    userAddress: smartAccountAddress ?? undefined,
    tokenAddress: selectedProductToken?.token_address as Address | undefined,
    enabled: !isSelectedTokenNative && !!selectedProductToken?.token_address,
  });

  // --- Hook for Native Balance (e.g., ETH) ---
  const {
    data: nativeBalanceData,
    isLoading: isLoadingNativeBalance,
    refetch: refetchNativeBalance,
    error: nativeBalanceError,
  } = useBalance({
    address: smartAccountAddress ?? undefined,
    query: {
      enabled: isSelectedTokenNative,
    },
  });

  // Network Context Integration
  const { networks, currentNetwork, switchChainAsync, isSwitchingNetwork } = useNetworkContext();

  // Step 7: Network Check & Switching Logic
  const requiredChainId = useMemo(() => {
    // Derive chainId from the SELECTED payment option
    const id = selectedProductToken?.network_chain_id;
    // Log the required chain ID to debug
    console.debug('[DEBUG ProductPaymentCard] Required chain ID:', id);
    return id ? Number(id) : undefined;
  }, [selectedProductToken]);

  const isCorrectNetwork = useMemo(() => {
    if (requiredChainId === undefined || !currentNetwork) {
      return false;
    }
    // Convert both to numbers to ensure proper comparison
    const walletChainId = Number(currentNetwork.network.chain_id);
    const requiredChainIdNum = Number(requiredChainId);

    console.debug('[DEBUG ProductPaymentCard] Network comparison:', {
      walletNetwork: currentNetwork.network.name,
      walletChainId,
      requiredNetwork: selectedProductToken?.network_name,
      requiredChainIdNum,
      match: walletChainId === requiredChainIdNum,
    });

    const correct = walletChainId === requiredChainIdNum;
    return correct;
  }, [currentNetwork, requiredChainId, selectedProductToken?.network_name]);

  const handleSwitchNetwork = async () => {
    if (requiredChainId === undefined || !switchChainAsync) {
      console.error('[DEBUG ProductPaymentCard] Cannot switch network:', {
        requiredChainId,
        switchChainAsyncAvailable: !!switchChainAsync,
      });

      toast({
        title: 'Error',
        description: 'Cannot determine required network or switch function unavailable.',
        variant: 'destructive',
      });
      return;
    }

    try {
      console.debug('[DEBUG ProductPaymentCard] Initiating network switch:', {
        fromNetwork: currentNetwork?.network.name,
        fromChainId: currentNetwork?.network.chain_id,
        toNetwork: selectedProductToken?.network_name,
        toChainId: requiredChainId,
      });

      // Ensure we're using a numeric chain ID for the switch
      const chainIdToSwitch = Number(requiredChainId);

      await switchChainAsync({ chainId: chainIdToSwitch });

      toast({
        title: 'Network Switch Initialized',
        description: 'Please confirm the switch in your wallet.',
      });
    } catch (error) {
      console.error('[DEBUG ProductPaymentCard] Network switch failed:', error);

      // Attempt to provide more specific error messages
      let errorMsg = 'Please try switching networks manually in your wallet.';

      if (error instanceof Error) {
        if (error.message.includes('rejected')) {
          errorMsg = 'Network switch was rejected. Please try again.';
        } else if (error.message.includes('already')) {
          errorMsg = 'Your wallet is already connected to this network.';
        } else if (error.message.includes('not configured')) {
          errorMsg = 'This network may need to be added to your wallet first.';
        }
      }

      toast({
        title: 'Network Switch Failed',
        description: errorMsg,
        variant: 'destructive',
      });
    }
  };

  // --- Add useEffect for fetching token price ---
  useEffect(() => {
    if (!selectedProductToken || !selectedProductToken.token_decimals) {
      setAmountInSelectedToken(null);
      setAmountBigInt(null);
      if (selectedProductToken && !selectedProductToken.token_decimals) {
        setPriceError('Token configuration error (missing decimals).');
      }
      return;
    }

    const tokenDecimals = selectedProductToken.token_decimals;

    const fetchPrice = async () => {
      setIsFetchingPrice(true);
      setPriceError(null);
      setAmountInSelectedToken(null);
      setAmountBigInt(null);

      try {
        const payload: TokenQuotePayload = {
          fiat_symbol: product.price.currency,
          token_symbol: selectedProductToken.token_symbol,
        };

        const priceApiUrl = `/api/tokens/quote`;

        const response = await fetch(priceApiUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(
            errorData.error || `Failed to fetch token price (Status: ${response.status})`
          );
        }

        const priceData: TokenQuoteResponse = await response.json();

        const tokenAmountInFiat = priceData.token_amount_in_fiat;

        if (typeof tokenAmountInFiat !== 'number' || tokenAmountInFiat <= 0) {
          throw new Error('Invalid or missing price data received from API.');
        }

        if (tokenDecimals === undefined) {
          throw new Error('Token configuration error (missing decimals).');
        }

        try {
          // Convert product price from pennies to a decimal string
          const productPriceInFiat = product.price.unit_amount_in_pennies / 100;
          const productPriceStr = productPriceInFiat.toFixed(tokenDecimals);
          const scaledProductPrice = parseUnits(productPriceStr, tokenDecimals);

          const tokenAmountStr = tokenAmountInFiat.toFixed(tokenDecimals);
          const scaledTokenAmount = parseUnits(tokenAmountStr, tokenDecimals);

          if (scaledTokenAmount === BigInt(0)) {
            throw new Error('Token price is zero, cannot calculate amount.');
          }

          const multiplier = BigInt(10) ** BigInt(tokenDecimals);
          const numerator = scaledProductPrice * multiplier;

          const halfDivisor = scaledTokenAmount / BigInt(2);
          const adjustedNumerator = numerator + halfDivisor;

          const calculatedBigInt = adjustedNumerator / scaledTokenAmount;

          setAmountBigInt(calculatedBigInt);

          const displayDecimals = Math.min(tokenDecimals, 6);

          const fullFormattedAmount = formatUnits(calculatedBigInt, tokenDecimals);

          const roundedDisplayAmount = parseFloat(fullFormattedAmount).toFixed(displayDecimals);

          setAmountInSelectedToken(roundedDisplayAmount);
        } catch (e) {
          console.error('[DEBUG ProductPaymentCard] Error during BigInt amount calculation:', e);
          throw new Error('Failed to calculate token amount accurately.');
        }
      } catch (error) {
        console.error('[DEBUG ProductPaymentCard] Price Fetch Effect: Error caught:', error);
        setPriceError(error instanceof Error ? error.message : 'Could not load token price');
        setAmountInSelectedToken(null);
        setAmountBigInt(null);
      } finally {
        setIsFetchingPrice(false);
      }
    };

    fetchPrice();
  }, [
    selectedProductToken,
    product.price.unit_amount_in_pennies,
    product.price.currency,
    product.product_tokens,
  ]);

  // Set isMounted to true once component mounts
  useEffect(() => {
    setIsMounted(true);

    // Initial debug - log the current wallet and product state
    console.debug('[DEBUG ProductPaymentCard] Component mounted:', {
      isConnected,
      walletChainId: connectedChainId,
      availablePaymentOptions: product.product_tokens?.length || 0,
      defaultNetwork: product.product_tokens?.[0]?.network_name,
      defaultChainId: product.product_tokens?.[0]?.network_chain_id,
    });
  }, [isConnected, connectedChainId, product.product_tokens]);

  // Network and payment option synchronization effect
  useEffect(() => {
    // Skip if product has no payment options
    if (!product.product_tokens || product.product_tokens.length === 0) return;

    console.debug('[DEBUG ProductPaymentCard] Network sync running:', {
      isConnected,
      connectedChainId,
      availableNetworks: product.product_tokens.map((opt) => ({
        name: opt.network_name,
        chainId: opt.network_chain_id,
      })),
    });

    // Find a payment option matching the current connected chain
    if (isConnected && connectedChainId) {
      const connectedChainIdNum = Number(connectedChainId);
      const matchingOptionIndex = product.product_tokens.findIndex(
        (option) => Number(option.network_chain_id) === connectedChainIdNum
      );

      console.debug('[DEBUG ProductPaymentCard] Wallet network matching result:', {
        connectedChainIdNum,
        matchingOptionIndex,
        matchedNetwork:
          matchingOptionIndex >= 0
            ? product.product_tokens[matchingOptionIndex].network_name
            : 'none',
      });

      if (matchingOptionIndex >= 0) {
        // If we found a matching network, select that payment option
        setSelectedOptionIndex(matchingOptionIndex);
        setSelectedProductTokenId(product.product_tokens[matchingOptionIndex].product_token_id);
        return;
      }
    }

    // Default: If no match found or wallet not connected, select the first option
    console.debug('[DEBUG ProductPaymentCard] Using default payment option (first one)');
    setSelectedOptionIndex(0);
    setSelectedProductTokenId(product.product_tokens[0].product_token_id);
  }, [isConnected, connectedChainId, product.product_tokens]);

  // Step 4: Update Smart Account Explorer Link
  const smartAccountExplorerLink = useMemo(() => {
    // This console log is for debugging the selectedPaymentOptionId value
    console.debug('[DEBUG ProductPaymentCard] Selected product token ID:', selectedProductTokenId);

    return generateExplorerLink(
      networks,
      currentNetwork?.network.chain_id,
      'address',
      smartAccountAddress
    );
  }, [networks, currentNetwork, smartAccountAddress, selectedProductTokenId]);

  // Format the base product price (always in USD until extended)
  const formatPrice = () => {
    const priceInPennies = product.price.unit_amount_in_pennies;
    const currency = product.price.currency || 'USD';
    const priceValue =
      typeof priceInPennies === 'number' ? (priceInPennies / 100).toFixed(2) : '0.00';
    const formatted = `${priceValue} ${currency.toUpperCase()}`;
    return formatted;
  };

  const formatInterval = () => {
    const interval = product.price.interval_type;
    const count = product.price.interval_count || 1;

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
    if (!text) {
      return;
    }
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
        console.error('[DEBUG ProductPaymentCard] copyToClipboard: Failed:', err);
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

  // Render logic
  if (!isMounted) {
    // Derive primary option for SSR display (won't have hooks)
    const ssrPrimaryOption = product.product_tokens?.[0];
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
            {product.price.interval_type ? (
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
                {ssrPrimaryOption?.network_name || 'N/A'}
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
          {product.price.interval_type ? (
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
              {selectedProductToken?.network_name || 'N/A'}
            </Badge>
          </div>

          <Separator className="my-4" />

          <div className="space-y-3">
            <Label className="font-medium">Select Payment Option</Label>
            <RadioGroup
              value={String(selectedOptionIndex)}
              onValueChange={(value) => setSelectedOptionIndex(parseInt(value, 10))}
              className="space-y-2"
              disabled={isConnected && !isCorrectNetwork}
            >
              {product.product_tokens?.map((option, index) => (
                <Label
                  key={`${option.network_id}-${option.token_id}`}
                  htmlFor={`option-${index}`}
                  className={cn(
                    'flex items-center justify-between space-x-2 rounded-md border border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground',
                    selectedOptionIndex === index && 'border-primary ring-1 ring-primary',
                    isConnected && !isCorrectNetwork && 'cursor-not-allowed opacity-50'
                  )}
                >
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value={String(index)} id={`option-${index}`} />
                    <span className="font-medium">{option.token_symbol}</span>
                    <span className="text-muted-foreground text-sm">on {option.network_name}</span>
                  </div>
                </Label>
              ))}
            </RadioGroup>
            {product.product_tokens?.length === 0 && (
              <p className="text-sm text-muted-foreground text-center">
                No payment options available for this product.
              </p>
            )}
            {isConnected && !isCorrectNetwork && selectedProductToken && (
              <div className="p-3 my-3 text-sm border rounded-md border-yellow-500 bg-yellow-50 text-yellow-700 flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 flex-shrink-0" />
                <div>
                  Your wallet is connected to <strong>{currentNetwork?.network.name}</strong>.
                  Please switch your wallet to <strong>{selectedProductToken?.network_name}</strong>{' '}
                  using the network switcher in the header to use this payment option.
                </div>
              </div>
            )}
          </div>

          <Separator className="my-4" />

          {/* --- Add Converted Price Display --- */}
          <div className="mt-4 p-4 rounded-md border bg-muted/50 min-h-[60px] flex items-center justify-center">
            {isFetchingPrice ? (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Calculating price...</span>
              </div>
            ) : priceError ? (
              <div className="flex items-center gap-2 text-red-600">
                <AlertTriangle className="h-4 w-4" />
                <span className="text-sm">Error: {priceError}</span>
              </div>
            ) : amountInSelectedToken && selectedProductToken ? (
              <div className="text-center">
                <span className="text-sm text-muted-foreground">You will pay:</span>
                <p className="text-lg font-semibold">
                  {amountInSelectedToken} {selectedProductToken.token_symbol}
                </p>
              </div>
            ) : (
              <span className="text-sm text-muted-foreground">Select an option to see price</span>
            )}
          </div>
          {/* --- End Converted Price Display --- */}

          <Separator className="my-4" />

          {/* Conditional rendering based on connection/account status */}
          {!isConnected ? (
            <>
              <div className="space-y-4">
                <div className="w-full">
                  <ConnectWalletButton />
                </div>
              </div>
            </>
          ) : !isMetaMask ? (
            <>
              <div className="flex items-center space-x-2 rounded-md border p-4">
                <ClientOnlyIcon icon={AlertTriangle} className="h-5 w-5 text-amber-500" />
                <div className="text-sm">
                  <p>MetaMask is required for smart account creation and delegation.</p>
                  <p>Please connect with MetaMask to continue.</p>
                </div>
              </div>
            </>
          ) : !isWalletCompatible ? (
            <>
              <div className="flex items-center space-x-2 rounded-md border p-4">
                <ClientOnlyIcon icon={AlertTriangle} className="h-5 w-5 text-amber-500" />
                <div className="text-sm">
                  <p>
                    Your wallet does not support message signing, which is required for smart
                    account creation and delegation.
                  </p>
                  <p>This may happen with hardware wallets or certain wallet types.</p>
                </div>
              </div>
            </>
          ) : !smartAccountAddress && !isCreatingSmartAccount ? (
            <>
              <div className="space-y-4">
                <div className="text-sm text-muted-foreground">
                  A smart account is required to subscribe to the product.
                </div>
                <Button onClick={createSmartAccount} className="w-full py-6 text-base">
                  Connect Smart Account
                </Button>
              </div>
            </>
          ) : isCreatingSmartAccount ? (
            <>
              <div className="flex items-center justify-center space-x-2 py-2">
                <span className="mr-2 h-4 w-4">
                  {isMounted && <ClientOnlyIcon icon={Loader2} className="animate-spin" />}
                </span>
                Creating Smart Account...
              </div>
            </>
          ) : (
            <>
              <div className="space-y-4">
                <div className="text-sm text-muted-foreground">
                  {isSmartAccountDeployed === null
                    ? 'Checking smart account deployment status...'
                    : isSmartAccountDeployed
                      ? 'Your smart account is ready for subscriptions.'
                      : 'Your smart account needs to be deployed before you can subscribe.'}
                </div>

                {/* Smart Account Address Display */}
                <div className="rounded-md border bg-muted/50 p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="text-sm font-medium flex items-center gap-2">
                      Smart Account Address:
                      {isCheckingDeployment && <Loader2 className="h-3 w-3 animate-spin" />}
                    </div>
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
                          smartAccountExplorerLink
                            ? 'View on explorer'
                            : 'Explorer link unavailable'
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
                            {smartAccountAddress ? (
                              formatAddress(smartAccountAddress)
                            ) : (
                              <Skeleton className="h-5 w-40" />
                            )}
                          </span>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p suppressHydrationWarning>{smartAccountAddress || 'Loading...'}</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>

                  {/* Deployment Status Badge */}
                  {isSmartAccountDeployed !== null && (
                    <div className="mt-2">
                      <Badge
                        variant={isSmartAccountDeployed ? 'default' : 'secondary'}
                        className={cn(
                          'text-xs',
                          isSmartAccountDeployed
                            ? 'bg-green-100 text-green-700 border-green-200'
                            : 'bg-yellow-100 text-yellow-700 border-yellow-200'
                        )}
                      >
                        {isSmartAccountDeployed ? 'Deployed' : 'Not Deployed'}
                      </Badge>
                    </div>
                  )}
                </div>

                {/* Deployment Button (only show if not deployed) */}
                {isSmartAccountDeployed === false && (
                  <div className="space-y-2">
                    <div className="p-3 text-sm border rounded-md border-blue-500 bg-blue-50 text-blue-700">
                      <div className="font-medium mb-1">Deployment Required</div>
                      <div>
                        Your smart account needs to be deployed on the blockchain before you can use
                        it for subscriptions.
                      </div>
                    </div>
                    <Button
                      onClick={deploySmartAccount}
                      disabled={isDeployingSmartAccount}
                      className="w-full"
                      variant="outline"
                    >
                      {isDeployingSmartAccount ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Deploying Smart Account...
                        </>
                      ) : (
                        'Deploy Smart Account'
                      )}
                    </Button>
                  </div>
                )}

                {/* Combined Balance Card - only show if deployed */}
                {isSmartAccountDeployed && (
                  <div className="rounded-md border bg-muted/50 p-4 space-y-3">
                    {/* --- Single Balance Display (Selected Token) --- */}
                    {selectedProductToken ? (
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <div className="text-sm font-medium flex items-center">
                            {/* Display symbol from selected option or hook data */}
                            {(isSelectedTokenNative
                              ? nativeBalanceData?.symbol
                              : selectedTokenSymbol) ||
                              selectedProductToken.token_symbol ||
                              'Token'}{' '}
                            Balance
                          </div>
                          {/* Conditional Refresh Button */}
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={() =>
                              isSelectedTokenNative
                                ? refetchNativeBalance()
                                : refetchSelectedToken()
                            }
                            disabled={
                              isSelectedTokenNative
                                ? isLoadingNativeBalance
                                : isLoadingSelectedToken
                            }
                            title={`Refresh ${selectedProductToken.token_symbol || 'Token'} balance`}
                          >
                            <ClientOnlyIcon
                              icon={RefreshCw}
                              className={`h-3 w-3 ${isSelectedTokenNative ? isLoadingNativeBalance : isLoadingSelectedToken ? 'animate-spin' : ''}`}
                            />
                          </Button>
                        </div>
                        {/* Conditional Error Display */}
                        {(isSelectedTokenNative ? nativeBalanceError : selectedTokenError) ? (
                          <div className="text-xs text-red-500">Error loading balance</div>
                        ) : (
                          /* Conditional Loading/Balance Display */
                          <div className="text-lg font-semibold" suppressHydrationWarning>
                            {(
                              isSelectedTokenNative
                                ? isLoadingNativeBalance
                                : isLoadingSelectedToken
                            ) ? (
                              <Skeleton className="h-6 w-24" />
                            ) : (
                              // Display formatted balance from the correct hook
                              `${isSelectedTokenNative ? nativeBalanceData?.formatted : selectedTokenBalance} ${isSelectedTokenNative ? nativeBalanceData?.symbol : selectedTokenSymbol || selectedProductToken.token_symbol || 'Tokens'}`
                            )}
                          </div>
                        )}
                      </div>
                    ) : (
                      // Optional: Placeholder if no option is selected yet
                      <div className="text-sm text-muted-foreground text-center h-[60px] flex items-center justify-center">
                        Select a payment option to view balance
                      </div>
                    )}
                    {/* --- END Single Balance Display --- */}

                    <Separator />

                    {/* Conditional Faucet Logic (already correct) */}
                    {selectedProductToken && selectedProductToken.token_symbol === 'USDC' && (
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
                            Request Testnet USDC
                          </Button>
                        ) : null}{' '}
                        {/* Optionally show nothing if cannot request */}
                        {/* Keep timer display logic */}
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
                    )}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </CardContent>
      <CardFooter className="w-full flex flex-col items-center gap-2 pt-4">
        {/* === Action Button Logic === */}
        {isConnected && smartAccountAddress && isCorrectNetwork && isSmartAccountDeployed && (
          <>
            <DelegationButton
              disabled={
                isCreatingSmartAccount ||
                isDeployingSmartAccount ||
                isSwitchingNetwork ||
                isFetchingPrice ||
                !!priceError ||
                !amountBigInt ||
                !selectedProductToken?.product_token_id ||
                !selectedProductToken?.token_decimals
              }
              priceId={product.price.id}
              productTokenId={selectedProductToken?.product_token_id}
              requiredChainId={requiredChainId}
              tokenAddress={selectedProductToken?.token_address as Address | undefined}
              tokenAmount={amountBigInt}
              tokenSymbol={selectedProductToken?.token_symbol}
              productName={product.name}
            />
          </>
        )}

        {isConnected && smartAccountAddress && !isCorrectNetwork && (
          <>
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
                `Switch to ${selectedProductToken?.network_name || 'Required Network'}`
              )}
            </Button>
          </>
        )}

        {isConnected && !smartAccountAddress && !isCreatingSmartAccount && (
          <>
            <Button
              onClick={createSmartAccount}
              className="w-full py-6 text-base"
              disabled={!isWalletCompatible || !isMetaMask}
            >
              Connect Smart Account
            </Button>
          </>
        )}

        {!isConnected && (
          <>
            <div className="text-sm text-muted-foreground">Connect wallet to proceed</div>
          </>
        )}
        {/* === End Action Button Logic === */}
      </CardFooter>
    </Card>
  );
}
