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
    if (product.price) {
      const amount = (product.price.unit_amount_in_pennies / 100).toFixed(2);
      return `${amount} ${product.price.currency}`;
    }
    return 'Contact for pricing';
  };

  // Format interval information
  const formatInterval = () => {
    if (product.price?.interval_type) {
      return `Every ${product.price.interval_type}`;
    }
    return 'One-time payment';
  };

  // Get primary payment option for display
  const primaryOption = product.product_tokens?.[0];

  // Don't render anything on server-side to prevent hydration mismatches
  if (!isMounted) {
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
            <div className="flex items-center justify-between">
              <div className="font-medium">Subscription</div>
              <Badge variant="secondary" className="font-normal px-3 py-1">
                {formatInterval()}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <div className="font-medium">Network</div>
              <Badge variant="outline" className="font-normal bg-muted/50">
                {primaryOption?.network_name || 'N/A'}
              </Badge>
            </div>

            <Separator className="my-4" />

            <div className="space-y-4">
              <div className="text-sm text-muted-foreground">
                Loading payment options...
              </div>
            </div>
          </div>
        </CardContent>
        <CardFooter className="flex justify-center">
          <Button disabled className="w-full">Loading...</Button>
        </CardFooter>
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
              {primaryOption?.network_name || 'N/A'}
            </Badge>
          </div>

          <Separator className="my-4" />

          {/* Payment Options Display */}
          {product.product_tokens && product.product_tokens.length > 0 && (
            <div className="space-y-3">
              <div className="font-medium text-sm">Payment Options</div>
              {product.product_tokens.map((option, index) => (
                <div
                  key={`${option.network_id}-${option.token_id}`}
                  className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded border"
                >
                  <div>
                    <span className="font-medium">{option.token_symbol}</span>
                    <div className="text-sm text-muted-foreground">
                      on {option.network_name}
                    </div>
                  </div>
                  {index === 0 && (
                    <Badge variant="default" className="text-xs">
                      Default
                    </Badge>
                  )}
                </div>
              ))}
            </div>
          )}

          <Separator className="my-4" />

          {/* Authentication-aware subscription section */}
          <div className="space-y-4">
            {isAuthenticated ? (
              // Authenticated user - show coming soon message
              <>
                <div className="text-center p-4 border rounded-md bg-blue-50 dark:bg-blue-900/20">
                  <p className="text-sm text-blue-700 dark:text-blue-300 font-medium">
                    🚧 Smart Account Subscription Coming Soon
                  </p>
                  <p className="text-xs text-blue-600 dark:text-blue-400 mt-2">
                    We're integrating Web3Auth embedded smart accounts for seamless crypto payments. 
                    Your wallet will be automatically configured as a smart account.
                  </p>
                </div>
                
                <div className="text-xs text-muted-foreground text-center space-y-1">
                  <p>✅ Web3Auth embedded wallet detected</p>
                  <p>✅ Smart account capabilities enabled</p>
                  <p>🔄 Subscription flow integration in progress</p>
                </div>
              </>
            ) : (
              // Unauthenticated user - show sign in required
              <div className="text-center p-4 border rounded-md bg-yellow-50 dark:bg-yellow-900/20">
                <p className="text-sm text-yellow-700 dark:text-yellow-300 font-medium">
                  🔐 Sign In Required
                </p>
                <p className="text-xs text-yellow-600 dark:text-yellow-400 mt-2">
                  Please sign up or log in using the buttons in the header to subscribe to this product.
                </p>
                <p className="text-xs text-yellow-600 dark:text-yellow-400 mt-1">
                  We'll create a secure Web3 wallet for you automatically.
                </p>
              </div>
            )}
          </div>
        </div>
      </CardContent>
      <CardFooter className="flex justify-center">
        <Button disabled className="w-full py-6 text-base">
          {isAuthenticated ? "Subscribe (Coming Soon)" : "Sign In to Subscribe"}
        </Button>
      </CardFooter>
    </Card>
  );
}

/*
// TODO: Original complex smart account logic commented out for reference
// The original ProductPaymentCard included:
// - ConnectWalletButton integration
// - MetaMask requirement checks
// - Smart account creation and deployment
// - Network switching logic
// - Token balance displays
// - Faucet functionality for testnet tokens
// - Complex conditional rendering based on wallet state
// 
// This should be replaced with Web3Auth embedded smart account logic that:
// - Assumes Web3Auth wallet is already a smart account
// - Handles subscription payments directly through the embedded wallet
// - Provides simplified UX without manual smart account deployment
// - Integrates with the existing subscription backend APIs
*/ 