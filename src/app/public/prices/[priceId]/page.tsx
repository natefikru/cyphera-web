'use client';

import { useState, useEffect } from 'react';
import { notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { ProductPaymentCard } from '@/components/public/product-payment-card';
import { PublicHeader } from '@/components/public/public-header';
import { USDCBalanceCard } from '@/components/public/usdc-balance-card';
import { GetPublicProductByPriceIdParams, PublicProductResponse } from '@/types/product';
import { useWeb3AuthInitialization } from '@/hooks/use-web3auth-initialization';

interface ProductByPriceIdPageProps {
  params: Promise<GetPublicProductByPriceIdParams>;
}

export default function ProductByPriceIdPage({ params }: ProductByPriceIdPageProps) {
  const [product, setProduct] = useState<PublicProductResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [customerData, setCustomerData] = useState<any>(null);
  const [resolvedParams, setResolvedParams] = useState<GetPublicProductByPriceIdParams | null>(null);
  
  // Web3Auth initialization tracking
  const { isInitializing, isAuthenticated, userInfo, isConnected } = useWeb3AuthInitialization();

  // Resolve params first
  useEffect(() => {
    async function resolveParams() {
      try {
        const resolved = await params;
        setResolvedParams(resolved);
      } catch (error) {
        console.error('Failed to resolve params:', error);
        setError('Failed to load page parameters');
        setLoading(false);
      }
    }
    resolveParams();
  }, [params]);

  // Fetch product data once params are resolved
  useEffect(() => {
    if (!resolvedParams?.priceId) return;

    async function fetchProduct() {
      try {
        setLoading(true);
        setError(null);
        
        // Type guard to ensure resolvedParams is not null
        if (!resolvedParams) return;
        
        console.log('🔄 Fetching product for priceId:', resolvedParams.priceId);
        
        const response = await fetch(`/api/public/prices/${resolvedParams.priceId}`);
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || 'Failed to fetch product');
        }
        
        const productData = await response.json();
        console.log('✅ Product data received:', productData);
        setProduct(productData);
      } catch (err) {
        console.error('❌ Failed to fetch product:', err);
        
        // More detailed error handling
        if (err instanceof Error) {
          setError(err.message);
        } else {
          setError('Failed to load product');
        }
      } finally {
        setLoading(false);
      }
    }

    fetchProduct();
  }, [resolvedParams]);

  const handleLoginSuccess = (data: any) => {
    setCustomerData(data);
    console.log('✅ Customer signed in successfully:', data);
  };

  // Show loading state for product data OR Web3Auth initialization
  if (loading || isInitializing) {
    return (
      <div className="flex-1 container mx-auto p-8 space-y-8">
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
          <p className="ml-4 text-gray-600">
            {loading ? 'Loading product...' : 'Initializing authentication...'}
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex-1 container mx-auto p-8 space-y-8">
        <div className="text-center">
          <h1 className="text-4xl font-bold mb-4">Error Loading Product</h1>
          <p className="text-red-600 mb-4">{error}</p>
          <Link 
            href="/" 
            className="inline-block px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700"
          >
            Return Home
          </Link>
        </div>
      </div>
    );
  }

  if (!product) {
    notFound();
  }

  // Format pricing information
  const formatPrice = () => {
    if (product.price) {
      const amount = (product.price.unit_amount_in_pennies / 100).toFixed(2);
      return `$${amount} ${product.price.currency} / ${product.price.interval_type}`;
    }
    return 'Contact for pricing';
  };

  // Always show product information publicly
  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-900">
      <PublicHeader onLoginSuccess={handleLoginSuccess} />
      
      <div className="container mx-auto p-8 space-y-8">
        <div className="max-w-4xl mx-auto">
          {/* Product Header */}
          <div className="text-center mb-8">
            <h1 className="text-5xl font-bold mb-4">{product.name || 'Product'}</h1>
            {product.description && (
              <p className="text-xl text-muted-foreground mb-6">{product.description}</p>
            )}
            
            {/* Pricing Display */}
            <div className="mb-6">
              <div className="text-3xl font-bold text-purple-600 mb-2">
                {formatPrice()}
              </div>
              {product.price?.term_length && (
                <p className="text-sm text-muted-foreground">
                  {product.price.term_length} payment term
                </p>
              )}
            </div>

            {/* Product Image */}
            {product.image_url && product.image_url.trim() !== '' && (
              <div className="relative w-full max-w-2xl mx-auto h-64 rounded-lg overflow-hidden mb-8">
                <Image
                  src={product.image_url}
                  alt={product.name || 'Product'}
                  fill
                  className="object-cover"
                  priority
                />
              </div>
            )}
          </div>

          {/* Call to Action */}
          <div className="text-center space-y-6">
            <div className="max-w-md mx-auto">
              <ProductPaymentCard 
                product={product} 
                isAuthenticated={isAuthenticated}
              />
            </div>
            
            {/* USDC Balance & Faucet - Only show when authenticated */}
            {isAuthenticated && (
              <div className="max-w-md mx-auto">
                <USDCBalanceCard productNetwork={product.product_tokens?.[0]} />
              </div>
            )}
          </div>

          {/* Customer Success Message */}
          {customerData && (
            <div className="mt-8 p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
              <h3 className="font-semibold text-green-800 dark:text-green-200 mb-2">
                ✅ Account Created Successfully
              </h3>
              <p className="text-sm text-green-700 dark:text-green-300">
                Welcome {customerData.customer?.name}! Your account and wallet have been created. You can now subscribe to products.
              </p>
              {customerData.customer?.wallet_address && (
                <p className="text-xs text-green-600 dark:text-green-400 font-mono mt-1">
                  Wallet: {customerData.customer.wallet_address.slice(0, 6)}...{customerData.customer.wallet_address.slice(-4)}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
