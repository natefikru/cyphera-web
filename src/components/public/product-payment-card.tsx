'use client';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from '@/components/ui/card';
import { useAccount, useBalance } from 'wagmi';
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
import { type Address, parseUnits, formatUnits } from 'viem';
import { TokenPriceResponse } from '@/types/api';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useUSDCBalance } from '@/lib/web3/hooks/useUSDCBalance';
import { formatDistanceToNow } from 'date-fns';
import { PublicProduct } from '@/services/cyphera-api/public';
import { useNetworkContext } from '@/contexts/network-context';
import { generateExplorerLink } from '@/lib/utils/explorers';
import { formatAddress } from '@/lib/utils/circle';
import { Skeleton } from '@/components/ui/skeleton';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import type { TokenPricePayload } from '@/types/api';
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
  // Log props on entry

  // --- State Declarations (Moved near top) ---
  const [isCopied, setIsCopied] = useState(false);
  const { toast } = useToast();
  const [isMounted, setIsMounted] = useState(false);
  const [selectedOptionIndex, setSelectedOptionIndex] = useState<number>(0);
  const [amountInSelectedToken, setAmountInSelectedToken] = useState<string | null>(null);
  const [amountBigInt, setAmountBigInt] = useState<bigint | null>(null);
  const [isFetchingPrice, setIsFetchingPrice] = useState(false);
  const [priceError, setPriceError] = useState<string | null>(null);

  // --- Hooks ---
  const { isConnected } = useAccount();
  const {
    smartAccountAddress,
    isCreatingSmartAccount,
    isWalletCompatible,
    isMetaMask,
    createSmartAccount,
  } = useSmartAccount();
  const {
    isRequestingFaucet,
    requestFaucet,
    canRequestFaucet,
    lastFaucetRequest,
    timeUntilNextRequest,
  } = useUSDCBalance(smartAccountAddress ?? undefined);

  // Derive selected payment option from state
  const selectedPaymentOption = useMemo(() => {
    // Reset price states when option changes before deriving
    setAmountInSelectedToken(null);
    setAmountBigInt(null);
    setPriceError(null);
    setIsFetchingPrice(false);
    const option = product.paymentOptions?.[selectedOptionIndex];
    return option;
  }, [product.paymentOptions, selectedOptionIndex]);

  // Determine if the selected token is native *before* calling hooks that depend on it
  const isSelectedTokenNative = useMemo(
    () => selectedPaymentOption?.token.symbol === 'ETH', // Or your primary native symbol
    [selectedPaymentOption]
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
    tokenAddress: selectedPaymentOption?.token.address as Address | undefined,
    enabled: !isSelectedTokenNative && !!selectedPaymentOption?.token.address, // Pass the calculated enabled state
  });

  // --- Hook for Native Balance (e.g., ETH) ---
  const {
    data: nativeBalanceData, // Contains value (BigInt), formatted (string), symbol (string)
    isLoading: isLoadingNativeBalance,
    refetch: refetchNativeBalance,
    error: nativeBalanceError,
  } = useBalance({
    address: smartAccountAddress ?? undefined,
    query: {
      enabled: isSelectedTokenNative, // Only run this hook if it's native ETH
    },
  });

  // Network Context Integration
  const { networks, currentNetwork, switchChainAsync, isSwitchingNetwork } = useNetworkContext();

  // Step 7: Network Check & Switching Logic
  const requiredChainId = useMemo(() => {
    // Derive chainId from the SELECTED payment option
    const id = selectedPaymentOption?.network?.chainId; // Now uses the declared variable
    return id;
  }, [selectedPaymentOption]); // Depend on the selected option

  const isCorrectNetwork = useMemo(() => {
    if (requiredChainId === undefined || !currentNetwork) {
      return false;
    }
    const correct = currentNetwork.chain_id === requiredChainId;
    return correct;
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
      console.error('[DEBUG ProductPaymentCard] Network switch failed:', error);
      toast({
        title: 'Network Switch Failed',
        description: 'Please try switching networks manually in your wallet.',
        variant: 'destructive',
      });
    }
  };

  // --- Add useEffect for fetching token price ---
  useEffect(() => {
    if (!selectedPaymentOption || !selectedPaymentOption.token.decimals) {
      setAmountInSelectedToken(null);
      setAmountBigInt(null);
      if (selectedPaymentOption && !selectedPaymentOption.token.decimals) {
        setPriceError('Token configuration error (missing decimals).');
      }
      return;
    }

    const { decimals } = selectedPaymentOption.token;

    const fetchPrice = async () => {
      setIsFetchingPrice(true);
      setPriceError(null);
      setAmountInSelectedToken(null);
      setAmountBigInt(null);

      try {
        const payload: TokenPricePayload = {
          fiat_symbol: 'USD', // Convert FROM USD
          token_symbol: selectedPaymentOption.token.symbol, // Convert TO selected token symbol
          // Add chain_id and token_contract_address if your /api/tokens/price endpoint requires them
          // chain_id: String(selectedPaymentOption.network.chainId),
          // token_contract_address: selectedPaymentOption.token.address,
        };

        const priceApiUrl = `/api/tokens/price`; // Use the correct endpoint

        const response = await fetch(priceApiUrl, {
          method: 'POST', // Change method to POST
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload), // Send payload in body
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(
            errorData.error || `Failed to fetch token price (Status: ${response.status})`
          );
        }

        // --- IMPORTANT: Adjust based on actual response structure ---
        // Assuming response contains the USD price of 1 unit of the token
        const priceData: TokenPriceResponse = await response.json();

        // --- Adjust this field access based on your actual TokenPriceResponse structure ---
        // Assume the response contains the price of 1 unit of the token in the requested fiat (USD)
        const tokenPriceInFiat = priceData.token_price_in_fiat;

        if (typeof tokenPriceInFiat !== 'number' || tokenPriceInFiat <= 0) {
          throw new Error('Invalid or missing price data received from API.');
        }

        // --- Calculate amount using BigInt for precision ---
        const intermediatePrecision = 18; // Extra decimals for intermediate scaling

        try {
          // Scale product price (USD) by intermediate precision
          const productPriceStr = product.price.toFixed(intermediatePrecision);
          const scaledProductPrice = parseUnits(productPriceStr, intermediatePrecision);

          // Scale token price (USD per Token) by intermediate precision
          const tokenPriceStr = tokenPriceInFiat.toFixed(intermediatePrecision);
          const scaledTokenPrice = parseUnits(tokenPriceStr, intermediatePrecision);

          if (scaledTokenPrice === BigInt(0)) {
            // Avoid division by zero
            throw new Error('Token price is zero, cannot calculate amount.');
          }

          // Calculate final amount in token's smallest unit with rounding:
          const multiplier = BigInt(10) ** BigInt(decimals);
          const numerator = scaledProductPrice * multiplier;

          // --- Add rounding adjustment ---
          const halfDivisor = scaledTokenPrice / BigInt(2);
          const adjustedNumerator = numerator + halfDivisor;
          // --- End rounding adjustment ---

          // Perform division with the adjusted numerator
          const calculatedBigInt = adjustedNumerator / scaledTokenPrice;

          setAmountBigInt(calculatedBigInt);

          // --- Format for display (Using toFixed for rounding) ---
          const displayDecimals = Math.min(decimals, 6); // Max 6 decimals for display

          // Get the full precision string from formatUnits
          const fullFormattedAmount = formatUnits(calculatedBigInt, decimals);

          // Use parseFloat and toFixed() to achieve standard rounding for display
          const roundedDisplayAmount = parseFloat(fullFormattedAmount).toFixed(displayDecimals);
          // --- End Formatting ---

          setAmountInSelectedToken(roundedDisplayAmount); // Set the rounded string for display
        } catch (e) {
          console.error('[DEBUG ProductPaymentCard] Error during BigInt amount calculation:', e);
          throw new Error('Failed to calculate token amount accurately.');
        }
        // --- End BigInt Calculation ---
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
  }, [selectedPaymentOption, product.price]); // Re-fetch if selected option or product base price changes

  // Set isMounted to true once component mounts
  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Step 2: Identify Primary Payment Option
  const primaryPaymentOption = useMemo(() => {
    const option = product.paymentOptions?.[0];
    return option;
  }, [product.paymentOptions]);

  // Step 4: Update Smart Account Explorer Link
  const smartAccountExplorerLink = useMemo(() => {
    return generateExplorerLink(
      networks,
      currentNetwork?.chain_id, // Use wallet's connected chain ID
      'address',
      smartAccountAddress // The address to link to
    );
  }, [networks, currentNetwork, smartAccountAddress]);

  // Format the base product price (always in USD until extended)
  const formatPrice = () => {
    const priceValue = typeof product.price === 'number' ? product.price.toFixed(2) : '0.00';
    // Always display the base price as the fiat currency, USD by default
    const formatted = `${priceValue} USD`;
    return formatted;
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

          <Separator className="my-4" />

          <div className="space-y-3">
            <Label className="font-medium">Select Payment Option</Label>
            <RadioGroup
              value={String(selectedOptionIndex)}
              onValueChange={(value) => setSelectedOptionIndex(parseInt(value, 10))}
              className="space-y-2"
            >
              {product.paymentOptions?.map((option, index) => (
                <Label
                  key={`${option.network.id}-${option.token.id}`}
                  htmlFor={`option-${index}`}
                  className={cn(
                    'flex items-center justify-between space-x-2 rounded-md border border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground',
                    selectedOptionIndex === index && 'border-primary ring-1 ring-primary'
                  )}
                >
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value={String(index)} id={`option-${index}`} />
                    <span className="font-medium">{option.token.symbol}</span>
                    <span className="text-muted-foreground text-sm">on {option.network.name}</span>
                  </div>
                </Label>
              ))}
            </RadioGroup>
            {product.paymentOptions?.length === 0 && (
              <p className="text-sm text-muted-foreground text-center">
                No payment options available for this product.
              </p>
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
            ) : amountInSelectedToken && selectedPaymentOption ? (
              <div className="text-center">
                <span className="text-sm text-muted-foreground">You will pay:</span>
                <p className="text-lg font-semibold">
                  {amountInSelectedToken} {selectedPaymentOption.token.symbol}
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
                  Your smart account has been created. You can now Subscribe to the product.
                </div>

                {/* Smart Account Address Display */}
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
                </div>

                {/* Combined Balance Card */}
                <div className="rounded-md border bg-muted/50 p-4 space-y-3">
                  {/* --- Single Balance Display (Selected Token) --- */}
                  {selectedPaymentOption ? (
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <div className="text-sm font-medium flex items-center">
                          {/* Display symbol from selected option or hook data */}
                          {(isSelectedTokenNative
                            ? nativeBalanceData?.symbol
                            : selectedTokenSymbol) ||
                            selectedPaymentOption.token.symbol ||
                            'Token'}{' '}
                          Balance
                        </div>
                        {/* Conditional Refresh Button */}
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6"
                          onClick={() =>
                            isSelectedTokenNative ? refetchNativeBalance() : refetchSelectedToken()
                          }
                          disabled={
                            isSelectedTokenNative ? isLoadingNativeBalance : isLoadingSelectedToken
                          }
                          title={`Refresh ${selectedPaymentOption.token.symbol || 'Token'} balance`}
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
                            isSelectedTokenNative ? isLoadingNativeBalance : isLoadingSelectedToken
                          ) ? (
                            <Skeleton className="h-6 w-24" />
                          ) : (
                            // Display formatted balance from the correct hook
                            `${isSelectedTokenNative ? nativeBalanceData?.formatted : selectedTokenBalance} ${isSelectedTokenNative ? nativeBalanceData?.symbol : selectedTokenSymbol || selectedPaymentOption.token.symbol || 'Tokens'}`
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
                  {selectedPaymentOption && selectedPaymentOption.token.symbol === 'USDC' && (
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
              </div>
            </>
          )}
        </div>
      </CardContent>
      <CardFooter className="w-full flex flex-col items-center gap-2 pt-4">
        {/* === Action Button Logic === */}
        {isConnected && smartAccountAddress && isCorrectNetwork && (
          <>
            <DelegationButton
              disabled={
                isCreatingSmartAccount ||
                isSwitchingNetwork ||
                isFetchingPrice ||
                !!priceError ||
                !amountBigInt ||
                !selectedPaymentOption?.id ||
                !selectedPaymentOption?.token.decimals
              }
              productId={product.id}
              productTokenId={selectedPaymentOption?.id}
              requiredChainId={requiredChainId}
              tokenAddress={selectedPaymentOption?.token.address as Address | undefined}
              amount={amountBigInt}
              tokenSymbol={selectedPaymentOption?.token.symbol}
              tokenDecimals={selectedPaymentOption?.token.decimals}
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
                `Switch to ${primaryPaymentOption?.network?.name || 'Required Network'}`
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
