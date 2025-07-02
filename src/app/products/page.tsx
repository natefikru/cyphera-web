'use client';

import { MainSidebar } from '@/components/layout/main-sidebar';
import { Button } from '@/components/ui/button';
import { Package, MoreHorizontal } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { CreateProductDialog } from '@/components/products/create-product-dialog';
import { EditProductDialog } from '@/components/products/edit-product-dialog';
import { DeleteProductButton } from '@/components/products/delete-product-button';
import { PublishProductDialog } from '@/components/products/publish-product-dialog';
import { formatProductInterval, formatProductType } from '@/lib/utils/products';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { ProductsPagination } from '@/components/products/products-pagination';
import { ProductsRefreshHandler } from '@/components/products/products-refresh-handler';
import { SUPPORTED_CURRENCIES, DEFAULT_CURRENCY, CURRENCY_SYMBOLS } from '@/lib/constants/currency';
import { ProductResponse, ProductTokenResponse } from '@/types/product';
import { TokenResponse } from '@/types/token';
import { PaginatedResponse } from '@/types/common';
import { NetworkWithTokensResponse } from '@/types/network';
import { WalletResponse } from '@/types/wallet';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';

const ITEMS_PER_PAGE = 10;

export default function ProductsPage() {
  const [productsData, setProductsData] = useState<PaginatedResponse<ProductResponse> | null>(null);
  const [activeNetworks, setActiveNetworks] = useState<NetworkWithTokensResponse[]>([]);
  const [wallets, setWallets] = useState<WalletResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const searchParams = useSearchParams();
  const currentPage = Number(searchParams.get('page')) || 1;

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);
        setError(null);
        
        // Fetch products, networks, and wallets in parallel
        const [productsResponse, networksResponse, walletsResponse] = await Promise.all([
          fetch(`/api/products?page=${currentPage}&limit=${ITEMS_PER_PAGE}`),
          fetch('/api/networks?active=true'),
          fetch('/api/wallets')
        ]);

        if (!productsResponse.ok) {
          throw new Error(`Failed to fetch products: ${productsResponse.statusText}`);
        }

        if (!networksResponse.ok) {
          throw new Error(`Failed to fetch networks: ${networksResponse.statusText}`);
        }

        if (!walletsResponse.ok) {
          throw new Error(`Failed to fetch wallets: ${walletsResponse.statusText}`);
        }

        const productsResult = await productsResponse.json();
        const networksResult = await networksResponse.json();
        const walletsResult = await walletsResponse.json();

        setProductsData(productsResult);
        setActiveNetworks(networksResult || []);
        setWallets(walletsResult || []);
      } catch (err) {
        console.error('Failed to fetch data:', err);
        setError(err instanceof Error ? err.message : 'Failed to fetch data');
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [currentPage]);

  if (loading) {
    return (
      <div className="flex h-screen bg-white dark:bg-neutral-900">
        <MainSidebar />
        <main className="flex-1 flex flex-col min-h-screen">
          <div className="flex-1 container mx-auto p-8 space-y-6">
            <h1 className="text-3xl font-bold">Products</h1>
            <div className="flex items-center justify-center py-8">
              <div className="text-muted-foreground">Loading products...</div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-screen bg-white dark:bg-neutral-900">
        <MainSidebar />
        <main className="flex-1 flex flex-col min-h-screen">
          <div className="flex-1 container mx-auto p-8 space-y-6">
            <h1 className="text-3xl font-bold">Products</h1>
            <div className="flex items-center justify-center py-8">
              <div className="text-red-500">Error: {error}</div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const products = productsData?.data || [];
  const totalItems = productsData?.pagination?.total_items ?? 0;
  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * ITEMS_PER_PAGE + 1;
  const endItem = Math.min(currentPage * ITEMS_PER_PAGE, totalItems);

  return (
    <div className="flex h-screen bg-white dark:bg-neutral-900">
      <ProductsRefreshHandler />
      <MainSidebar />
      <main className="flex-1 flex flex-col min-h-screen">
        <div className="flex-1 container mx-auto p-8 space-y-6">
          <div className="flex justify-between items-center">
            <h1 className="text-3xl font-bold">Products</h1>
            <CreateProductDialog
              trigger={<Button className="flex items-center gap-2">Create Product</Button>}
              networks={activeNetworks}
              wallets={wallets}
              supportedCurrencies={SUPPORTED_CURRENCIES}
              defaultCurrency={DEFAULT_CURRENCY}
            />
          </div>

          {products.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 border rounded-lg bg-white dark:bg-neutral-900">
              <Package className="h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground text-center mb-4">
                No products found. Add your first product to get started.
              </p>
              <CreateProductDialog
                trigger={<Button className="flex items-center gap-2">Create Product</Button>}
                networks={activeNetworks}
                wallets={wallets}
                supportedCurrencies={SUPPORTED_CURRENCIES}
                defaultCurrency={DEFAULT_CURRENCY}
              />
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {products.map((product) => {
                  return (
                    <Card
                      key={product.id}
                      className="flex flex-col h-full transition-all duration-200 hover:shadow-lg hover:scale-[1.02] hover:border-blue-200 dark:hover:border-blue-800"
                    >
                      <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
                        <div className="space-y-1">
                          <h3 className="font-semibold text-lg">{product.name}</h3>
                          <p className="text-sm text-muted-foreground">{product.description}</p>
                        </div>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {product.active && <DropdownMenuItem>View Details</DropdownMenuItem>}
                            <EditProductDialog
                              product={product}
                              networks={activeNetworks}
                              wallets={wallets}
                              supportedCurrencies={SUPPORTED_CURRENCIES}
                              defaultCurrency={DEFAULT_CURRENCY}
                            />
                            <DeleteProductButton productId={product.id} />
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="flex justify-between items-center">
                          <div className="space-y-1">
                            <p className="text-sm font-medium">
                              {formatProductType(product.prices?.[0]?.type || '')}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {formatProductInterval(product)}
                            </p>
                          </div>
                          <p className="text-lg font-semibold">
                            {product.prices?.[0]?.currency === 'EUR' ? (
                              <>
                                {((product.prices?.[0]?.unit_amount_in_pennies ?? 0) / 100).toFixed(
                                  2
                                )}
                                {CURRENCY_SYMBOLS[product.prices?.[0]?.currency || ''] ||
                                  product.prices?.[0]?.currency}
                              </>
                            ) : (
                              <>
                                {CURRENCY_SYMBOLS[product.prices?.[0]?.currency || ''] ||
                                  product.prices?.[0]?.currency}
                                {((product.prices?.[0]?.unit_amount_in_pennies ?? 0) / 100).toFixed(
                                  2
                                )}
                              </>
                            )}
                          </p>
                        </div>
                        <div className="space-y-2">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              product.active
                                ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100'
                                : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-100'
                            }`}
                          >
                            {product.active ? 'Published' : 'Unpublished'}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {product.product_tokens
                            ?.filter(
                              (token: ProductTokenResponse) =>
                                token.id && token.network_id && token.token_id && token.active
                            )
                            .map((token: ProductTokenResponse) => {
                              const network = activeNetworks.find(
                                (n) => n.network.id === token.network_id
                              );
                              const tokenInfo = network?.tokens.find(
                                (t: TokenResponse) => t.id === token.token_id
                              );
                              if (!network || !tokenInfo) return null;

                              return (
                                <span
                                  key={`${token.network_id}:${token.token_id}`}
                                  className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-100 w-fit"
                                >
                                  {network.network.name} {tokenInfo.symbol}
                                </span>
                              );
                            })}
                        </div>
                      </CardContent>
                      <CardFooter className="mt-auto pt-6 flex justify-between">
                        {!product.active && <PublishProductDialog productId={product.id} />}
                        {product.active && (
                          <a
                            href={`/public/prices/${product.prices?.[0]?.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:underline text-blue-600 dark:text-blue-400 text-sm"
                          >
                            View Public Link
                          </a>
                        )}
                      </CardFooter>
                    </Card>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {productsData && (productsData.pagination?.total_items || 0) > 0 && (
          <div className="container mx-auto px-8 pb-8">
            <ProductsPagination
              currentPage={currentPage}
              hasMore={productsData.has_more}
              startItem={startItem}
              endItem={endItem}
              total={totalItems}
            />
          </div>
        )}
      </main>
    </div>
  );
}
