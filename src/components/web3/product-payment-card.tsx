'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatProductType } from '@/lib/utils/products';
import { useAccount } from 'wagmi';
import { Button } from '@/components/ui/button';
import Image from 'next/image';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import { Coins } from 'lucide-react';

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
    product_type: string;
    interval?: string;
    interval_count?: number;
    merchant_paid_gas: boolean;
    paymentOptions: PaymentOption[];
  };
}

export function ProductPaymentCard({ product }: ProductPaymentCardProps) {
  const { isConnected } = useAccount();
  const [selectedPaymentOption, setSelectedPaymentOption] = useState<string | undefined>(
    product.paymentOptions[0]?.id
  );
  const [failedImages, setFailedImages] = useState<Set<string>>(new Set());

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

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Choose Your Payment Option</CardTitle>
          {price && (
            <div className="text-2xl font-bold">
              {price} {currency}
            </div>
          )}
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
                    onClick={() => setSelectedPaymentOption(option.id)}
                    className={cn(
                      'w-full flex items-center gap-2 px-4 py-3 rounded-lg border transition-colors',
                      selectedPaymentOption === option.id
                        ? 'border-primary bg-primary/5'
                        : 'border-border hover:border-primary/50'
                    )}
                  >
                    <div className="relative w-6 h-6 flex items-center justify-center">
                      {!failedImages.has(option.token.id) ? (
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
                  </button>
                ))}
              </div>
            </div>
          )}

          <Button
            className="w-full"
            disabled={!isConnected || !selectedPaymentOption}
            onClick={() => {
              // TODO: Handle subscription with selected payment option
              console.log('Selected payment option:', selectedPaymentOption);
            }}
          >
            Subscribe Now
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
