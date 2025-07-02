'use client';

import { useState, useEffect } from 'react';
import { notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { ProductPaymentCard } from '@/components/public/product-payment-card';
import { PublicAPI } from '@/services/cyphera-api/public';
import { HeaderConnectionInfo } from '@/components/public/header-connection-info';
import { CustomerWeb3AuthLogin } from '@/components/auth/customer-web3auth-login';
import { GetPublicProductByPriceIdParams, PublicProductResponse } from '@/types/product';
import { useWeb3AuthUser, useWeb3Auth } from '@web3auth/modal/react';

interface ProductByPriceIdPageProps {
  params: GetPublicProductByPriceIdParams;
}

// Safe Web3Auth user hook
function useSafeCustomerAuth() {
  try {
    const { userInfo } = useWeb3AuthUser();
    const { isConnected } = useWeb3Auth();
    return { userInfo, isConnected };
  } catch (error) {
    console.warn('⚠️ Web3Auth context not available');
    return { userInfo: null, isConnected: false };
  }
}

export default function ProductByPriceIdPage({ params }: ProductByPriceIdPageProps) {
  const [product, setProduct] = useState<PublicProductResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [customerData, setCustomerData] = useState<any>(null);
  
  // Safe Web3Auth hooks
  const { userInfo, isConnected } = useSafeCustomerAuth();

  // Fetch product data
  useEffect(() => {
    async function fetchProduct() {
      try {
        setLoading(true);
  const publicAPI = new PublicAPI();
        const productData = await publicAPI.getPublicProductByPriceId(params.priceId);
        setProduct(productData);
      } catch (err) {
        console.error('Failed to fetch product:', err);
        setError('Failed to load product');
      } finally {
        setLoading(false);
      }
    }

    fetchProduct();
  }, [params.priceId]);

  const handleCustomerSigninSuccess = (data: any) => {
    setCustomerData(data);
    console.log('✅ Customer signed in successfully:', data);
  };

  if (loading) {
    return (
      <div className="flex-1 container mx-auto p-8 space-y-8">
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    notFound();
  }

  // Show authentication form if not connected
  if (!isConnected || !userInfo) {
  return (
      <div className="flex-1 container mx-auto p-8 space-y-8">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold mb-2">{product.name}</h1>
            <p className="text-lg text-muted-foreground">{product.description}</p>
            {product.image_url && product.image_url.trim() !== '' && (
              <div className="mt-4 relative w-full h-48 rounded-lg overflow-hidden">
                <Image
                  src={product.image_url}
                  alt={product.name}
                  fill
                  className="object-cover"
                  priority
                />
              </div>
            )}
          </div>
          
          <div className="bg-white dark:bg-neutral-800 rounded-lg border p-8 shadow-sm">
            <div className="text-center mb-6">
              <h2 className="text-2xl font-semibold mb-2">Sign In Required</h2>
              <p className="text-muted-foreground">
                Please sign in with Web3Auth to subscribe to this product and manage your account.
              </p>
            </div>
            
            <CustomerWeb3AuthLogin 
              autoConnect={false}
              onSuccess={handleCustomerSigninSuccess}
            />
          </div>
        </div>
      </div>
    );
  }

  // Show product page for authenticated customers
  return (
    <div className="flex-1 container mx-auto p-8 space-y-8">
        <div>
          <h1 className="text-4xl font-bold mb-2">{product.name}</h1>
          <p className="text-lg text-muted-foreground">{product.description}</p>
          {product.image_url && product.image_url.trim() !== '' && (
            <div className="mt-4 relative w-full h-48 rounded-lg overflow-hidden">
              <Image
                src={product.image_url}
                alt={product.name}
                fill
                className="object-cover"
                priority
              />
            </div>
          )}
        </div>

        <div className="flex justify-center">
          <div className="w-full max-w-md">
            <ProductPaymentCard product={product} />
          </div>
        </div>

      {/* Customer Info Display */}
      {customerData && (
        <div className="mt-8 p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
          <h3 className="font-semibold text-green-800 dark:text-green-200 mb-2">
            ✅ Customer Account Created
          </h3>
          <p className="text-sm text-green-700 dark:text-green-300">
            Welcome {customerData.customer?.name}! Your account and embedded wallet have been created.
          </p>
          {customerData.customer?.wallet_address && (
            <p className="text-xs text-green-600 dark:text-green-400 font-mono mt-1">
              Wallet: {customerData.customer.wallet_address.slice(0, 6)}...{customerData.customer.wallet_address.slice(-4)}
            </p>
          )}
      </div>
      )}
    </div>
  );
}
