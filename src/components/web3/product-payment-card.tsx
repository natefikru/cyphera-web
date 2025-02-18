'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatProductType } from '@/lib/utils/products';
import { useAccount, useChainId, useConnect } from 'wagmi';
import { Button } from '@/components/ui/button';
import Image from 'next/image';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import { Coins, Loader2 } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { SUPPORTED_CHAIN_IDS, config } from '@/lib/web3/config';
import { formatPrice } from '@/lib/utils/format';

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
    product_type: string;
    interval?: string;
    interval_count?: number;
    price: number;
    merchant_paid_gas: boolean;
    wallet_address: string;
    paymentOptions: PaymentOption[];
  };
}

export function ProductPaymentCard({ product }: ProductPaymentCardProps) {
  const { isConnected, address } = useAccount();
  const chainId = useChainId();
  const { connect } = useConnect();
  const { toast } = useToast();
  const [selectedPaymentOption, setSelectedPaymentOption] = useState<string | undefined>(
    product.paymentOptions[0]?.id
  );
  const [failedImages, setFailedImages] = useState<Set<string>>(new Set());
  const [isSwitchingNetwork, setIsSwitchingNetwork] = useState(false);

  // const selectedOption = product.paymentOptions.find((opt) => opt.id === selectedPaymentOption);
  // const defaultOption = product.paymentOptions[0];

  // const subscriptionData = {
  //   title: `${product.name.replace(/\s+/g, '_')}${product.description ? `_${product.description.replace(/\s+/g, '_')}` : ''}`,
  //   token: selectedOption?.token.address || defaultOption.token.address,
  //   plan: {
  //     name: `${product.id}_subscription`,
  //     frequency: product.interval || 'month',
  //     volume: product.interval_count || 1,
  //     price: Number(product.price.toFixed(2)),
  //   },
  //   receiver: {
  //     address: product.wallet_address,
  //     networkId: selectedOption?.network.chainId || defaultOption.network.chainId,
  //   },
  // };

  // const { handleLogin, isAuthenticating } = useSubscription({
  //   subscriptionData,
  //   onSuccess: () => {
  //     toast({
  //       title: 'Success',
  //       description: 'Successfully authenticated with ActaLink.',
  //     });
  //   },
  //   onError: (error) => {
  //     toast({
  //       title: 'Error',
  //       description: error.message,
  //       variant: 'destructive',
  //     });
  //   },
  // });

  const handleSubscribe = () => {
    if (!isConnected || !address) {
      toast({
        title: 'Wallet Not Connected',
        description: 'Please connect your wallet first.',
        variant: 'destructive',
      });
      return;
    }
    console.log('Connected wallet address:', address);
  };

  const handleImageError = (tokenId: string) => {
    setFailedImages((prev) => new Set(prev).add(tokenId));
  };

  // Get the price from the first payment option since they're all the same
  const price = product.paymentOptions[0]?.price;
  const currency = product.paymentOptions[0]?.currency;

  const formatInterval = () => {
    if (!product.interval) return '';

    const interval = product.interval.toLowerCase();
    const count = product.interval_count || 1;

    if (count === 1) {
      return ` • Billed ${interval}`;
    }

    return ` • ${count}-month subscription`;
  };

  const handlePaymentOptionSelect = async (optionId: string) => {
    const option = product.paymentOptions.find((opt) => opt.id === optionId);
    if (!option) return;

    setSelectedPaymentOption(optionId);

    if (!isConnected) return;

    try {
      // Check if the chain ID is supported
      if (!SUPPORTED_CHAIN_IDS.includes(option.network.chainId as any)) {
        toast({
          title: 'Unsupported Network',
          description: `The network ${option.network.name} is not supported.`,
          variant: 'destructive',
        });
        return;
      }

      if (chainId !== option.network.chainId) {
        setIsSwitchingNetwork(true);
        await connect({
          chainId: option.network.chainId,
          connector: config.connectors[0],
        });
      }
    } catch (error) {
      console.error('Failed to switch network:', error);
      toast({
        title: 'Network Switch Failed',
        description: 'Failed to switch to the selected network. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsSwitchingNetwork(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Choose Your Payment Option</CardTitle>
          {price && <div className="text-2xl font-bold">{formatPrice(price, currency)}</div>}
        </div>
      </CardHeader>
      <CardContent className="space-y-8">
        <div>
          <h3 className="text-lg font-medium mb-2">Product Details</h3>
          <p className="text-sm text-muted-foreground mb-4">
            {formatProductType(product.product_type)}
            {formatInterval()}
          </p>
          <p className="text-sm text-muted-foreground mb-6">
            {product.merchant_paid_gas ? 'Gas fees covered by merchant' : 'Gas fees not included'}
          </p>

          {product.paymentOptions.length > 0 && (
            <div className="space-y-4 mb-6">
              <h4 className="text-sm font-medium">Select Payment Token</h4>
              <div className="space-y-2">
                {product.paymentOptions.map((option) => (
                  <button
                    key={option.id}
                    onClick={() => handlePaymentOptionSelect(option.id)}
                    className={cn(
                      'w-full flex items-center gap-2 px-4 py-3 rounded-lg border transition-colors',
                      selectedPaymentOption === option.id
                        ? 'border-primary bg-primary/5'
                        : 'border-border hover:border-primary/50'
                    )}
                    disabled={isSwitchingNetwork}
                  >
                    <div className="relative w-6 h-6 flex items-center justify-center">
                      {option.token.image_url && !failedImages.has(option.token.id) ? (
                        <Image
                          src={option.token.image_url}
                          alt={option.token.name}
                          fill
                          className="rounded-full"
                          onError={() => handleImageError(option.token.id)}
                        />
                      ) : (
                        <Coins className="h-5 w-5 text-muted-foreground" />
                      )}
                    </div>
                    <span className="flex-1 text-left">
                      Pay with {option.token.symbol} on {option.network.name}
                    </span>
                    {isSwitchingNetwork && selectedPaymentOption === option.id && (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          <Button
            disabled={!isConnected || isSwitchingNetwork}
            className="w-full"
            onClick={handleSubscribe}
          >
            Subscribe
          </Button>

          {/* <Button
            className="w-full"
            disabled={!isConnected || isSwitchingNetwork || isAuthenticating}
            onClick={handleLogin}
          >
            {isSwitchingNetwork ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Switching Network...
              </>
            ) : isAuthenticating ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Authenticating...
              </>
            ) : (
              'Login'
            )}
          </Button> */}
        </div>
      </CardContent>
    </Card>
  );
}
