'use client';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useState, useEffect } from 'react';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { PublicProductResponse } from '@/types/product';
import { Web3AuthDelegationButton } from '@/components/public/web3auth-delegation-button';

interface ProductPaymentCardProps {
  product: PublicProductResponse;
  isAuthenticated?: boolean;
}

export function ProductPaymentCard({ product, isAuthenticated = false }: ProductPaymentCardProps) {
  const [isMounted, setIsMounted] = useState(false);

  // Client-side mounting check to prevent hydration mismatches
  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Format pricing information
  const formatPrice = () => {
    if (!product.price || product.price.unit_amount_in_pennies === null || product.price.unit_amount_in_pennies === undefined) {
      return 'Price not available';
    }
    
    const amount = Number(product.price.unit_amount_in_pennies) / 100; // Convert cents to dollars
    return `$${amount.toFixed(2)}`;
  };

  // Get primary payment option for display
  const primaryOption = product.product_tokens?.[0];

  // Don't render until component is mounted (prevents hydration issues)
  if (!isMounted) {
    return (
      <Card className="w-full max-w-md">
        <CardContent className="p-6">
          <div className="animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md shadow-lg">
      <CardHeader className="text-center">
        <CardTitle className="text-xl font-bold">
          Subscribe to {product.name}
        </CardTitle>
        <CardDescription>
          {product.description || 'Get access to this product'}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Pricing Information */}
        <div className="text-center">
          <div className="text-3xl font-bold text-purple-600 mb-2">
            {formatPrice()}
          </div>
          {product.price?.term_length && (
            <p className="text-sm text-muted-foreground">
              {product.price.term_length} payment term
            </p>
          )}
        </div>

        <Separator />

        {/* Payment Method */}
        {primaryOption && (
          <div className="space-y-2">
            <h4 className="font-medium text-center">Payment Method</h4>
                         <div className="flex items-center justify-center gap-2">
               <Badge variant="outline" className="flex items-center gap-1">
                 {primaryOption.token_symbol}
            </Badge>
               <span className="text-sm text-muted-foreground">
                 on {primaryOption.network_name}
               </span>
             </div>
          </div>
        )}

        <Separator />

        {/* Subscription Action */}
        <div className="space-y-4">
          {isAuthenticated ? (
            // Authenticated user - show subscription button
            <div className="space-y-3">
              <div className="text-center p-3 border rounded-md bg-green-50 dark:bg-green-900/20">
                <p className="text-sm text-green-700 dark:text-green-300 font-medium">
                  ✅ Web3Auth Smart Account Ready
                </p>
                <p className="text-xs text-green-600 dark:text-green-400 mt-1">
                  Your embedded wallet is ready for seamless crypto payments.
                </p>
              </div>
                             {primaryOption && product.price && (
                 <Web3AuthDelegationButton
                   priceId={product.price.id}
                   productTokenId={primaryOption.product_token_id}
                   tokenAmount={BigInt(product.price.unit_amount_in_pennies || 0)}
                   disabled={false}
                 />
               )}
            </div>
          ) : (
            // Not authenticated - show sign in message
            <div className="text-center p-4 border rounded-md bg-orange-50 dark:bg-orange-900/20">
              <p className="text-sm text-orange-700 dark:text-orange-300 font-medium">
                🔐 Sign In Required
              </p>
              <p className="text-xs text-orange-600 dark:text-orange-400 mt-2">
                Please sign in using the Login or Sign Up buttons in the header to subscribe to this product.
              </p>
            </div>
          )}
        </div>
      </CardContent>

      <CardFooter className="flex justify-center">
        {!isAuthenticated && (
          <Button disabled className="w-full py-6 text-base">
            Sign In to Subscribe
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}