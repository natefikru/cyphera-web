'use client';

import { Button } from '@/components/ui/button';
import { formatProductInterval, formatProductType } from '@/lib/utils/products';
import { SUPPORTED_CURRENCIES, DEFAULT_CURRENCY, CURRENCY_SYMBOLS } from '@/lib/constants/currency';
import { ProductTokenResponse } from '@/types/product';
import { TokenResponse } from '@/types/token';
import { useSearchParams } from 'next/navigation';
import { useProductsPageData } from '@/lib/hooks/use-merchant-data';
import { ProductsGridSkeleton } from '@/components/ui/loading-skeleton';
import { Suspense } from 'react';
import dynamic from 'next/dynamic';

// Dynamically import lucide-react icons
const Package = dynamic(() => import('lucide-react').then((mod) => ({ default: mod.Package })), {
  loading: () => <div className="h-4 w-4 bg-muted animate-pulse rounded-sm" />,
  ssr: false,
});

const MoreHorizontal = dynamic(
  () => import('lucide-react').then((mod) => ({ default: mod.MoreHorizontal })),
  {
    loading: () => <div className="h-4 w-4 bg-muted animate-pulse rounded-sm" />,
    ssr: false,
  }
);

const Copy = dynamic(() => import('lucide-react').then((mod) => ({ default: mod.Copy })), {
  loading: () => <div className="h-4 w-4 bg-muted animate-pulse rounded-sm" />,
  ssr: false,
});

// Dynamically import heavy components to reduce initial bundle size
const DropdownMenu = dynamic(
  () => import('@/components/ui/dropdown-menu').then((mod) => ({ default: mod.DropdownMenu })),
  {
    loading: () => <div className="h-8 w-8 bg-muted animate-pulse rounded-md" />,
    ssr: false,
  }
);

const DropdownMenuContent = dynamic(
  () =>
    import('@/components/ui/dropdown-menu').then((mod) => ({ default: mod.DropdownMenuContent })),
  {
    loading: () => <div className="h-20 w-32 bg-muted animate-pulse rounded-md" />,
    ssr: false,
  }
);

const DropdownMenuItem = dynamic(
  () => import('@/components/ui/dropdown-menu').then((mod) => ({ default: mod.DropdownMenuItem })),
  {
    loading: () => <div className="h-8 w-full bg-muted animate-pulse rounded-md" />,
    ssr: false,
  }
);

const DropdownMenuTrigger = dynamic(
  () =>
    import('@/components/ui/dropdown-menu').then((mod) => ({ default: mod.DropdownMenuTrigger })),
  {
    loading: () => <div className="h-8 w-8 bg-muted animate-pulse rounded-md" />,
    ssr: false,
  }
);

const CreateProductDialog = dynamic(
  () =>
    import('@/components/products/create-product-dialog').then((mod) => ({
      default: mod.CreateProductDialog,
    })),
  {
    loading: () => <div className="h-10 w-32 bg-muted animate-pulse rounded-md" />,
    ssr: false,
  }
);

const EditProductDialog = dynamic(
  () =>
    import('@/components/products/edit-product-dialog').then((mod) => ({
      default: mod.EditProductDialog,
    })),
  {
    loading: () => <div className="h-8 w-8 bg-muted animate-pulse rounded-md" />,
    ssr: false,
  }
);

const DeleteProductButton = dynamic(
  () =>
    import('@/components/products/delete-product-button').then((mod) => ({
      default: mod.DeleteProductButton,
    })),
  {
    loading: () => <div className="h-8 w-8 bg-muted animate-pulse rounded-md" />,
    ssr: false,
  }
);

const PublishProductDialog = dynamic(
  () =>
    import('@/components/products/publish-product-dialog').then((mod) => ({
      default: mod.PublishProductDialog,
    })),
  {
    loading: () => <div className="h-8 w-8 bg-muted animate-pulse rounded-md" />,
    ssr: false,
  }
);

const Card = dynamic(() => import('@/components/ui/card').then((mod) => ({ default: mod.Card })), {
  loading: () => <div className="h-64 bg-muted animate-pulse rounded-md" />,
  ssr: false,
});

const CardContent = dynamic(
  () => import('@/components/ui/card').then((mod) => ({ default: mod.CardContent })),
  {
    loading: () => <div className="h-32 bg-muted animate-pulse rounded-md" />,
    ssr: false,
  }
);

const CardFooter = dynamic(
  () => import('@/components/ui/card').then((mod) => ({ default: mod.CardFooter })),
  {
    loading: () => <div className="h-12 bg-muted animate-pulse rounded-md" />,
    ssr: false,
  }
);

const CardHeader = dynamic(
  () => import('@/components/ui/card').then((mod) => ({ default: mod.CardHeader })),
  {
    loading: () => <div className="h-16 bg-muted animate-pulse rounded-md" />,
    ssr: false,
  }
);

const ProductsPagination = dynamic(
  () =>
    import('@/components/products/products-pagination').then((mod) => ({
      default: mod.ProductsPagination,
    })),
  {
    loading: () => <div className="h-10 w-full bg-muted animate-pulse rounded-md" />,
    ssr: false,
  }
);

const ProductsRefreshHandler = dynamic(
  () =>
    import('@/components/products/products-refresh-handler').then((mod) => ({
      default: mod.ProductsRefreshHandler,
    })),
  {
    loading: () => <div className="h-8 w-8 bg-muted animate-pulse rounded-md" />,
    ssr: false,
  }
);

const ITEMS_PER_PAGE = 10;

export default function ProductsPage() {
  const searchParams = useSearchParams();
  const currentPage = Number(searchParams.get('page')) || 1;

  // Use React Query hook for cached data fetching
  const {
    products: productsData,
    networks: activeNetworks,
    wallets,
    isLoading: loading,
    error,
  } = useProductsPageData(currentPage, ITEMS_PER_PAGE);

  if (loading) {
    return (
      <div className="space-y-6">
        <Suspense fallback={<div className="h-8 w-8 bg-muted animate-pulse rounded-md" />}>
          <ProductsRefreshHandler />
        </Suspense>
        <div className="flex justify-between items-center">
          <div className="h-10 w-32 bg-muted animate-pulse rounded-md" />
        </div>
        <ProductsGridSkeleton />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="text-red-500">Error: {error.message}</div>
      </div>
    );
  }

  const products = productsData?.data || [];
  const safeActiveNetworks = activeNetworks || [];
  const safeWallets = wallets || [];

  return (
    <div className="flex flex-col min-h-[calc(100vh-200px)]">
      <div className="flex-1 space-y-6">
        <Suspense fallback={<div className="h-8 w-8 bg-muted animate-pulse rounded-md" />}>
          <ProductsRefreshHandler />
        </Suspense>

        <div className="flex justify-end">
          <Suspense fallback={<div className="h-10 w-32 bg-muted animate-pulse rounded-md" />}>
            <CreateProductDialog
              trigger={<Button className="flex items-center gap-2">Create Product</Button>}
              networks={safeActiveNetworks}
              wallets={safeWallets}
              supportedCurrencies={SUPPORTED_CURRENCIES}
              defaultCurrency={DEFAULT_CURRENCY}
            />
          </Suspense>
        </div>

        {products.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 border rounded-lg bg-white dark:bg-neutral-900">
            <Suspense fallback={<div className="h-12 w-12 bg-muted animate-pulse rounded-md" />}>
              <Package className="h-12 w-12 text-muted-foreground mb-4" />
            </Suspense>
            <p className="text-muted-foreground text-center mb-4">
              No products found. Add your first product to get started.
            </p>
            <Suspense fallback={<div className="h-10 w-32 bg-muted animate-pulse rounded-md" />}>
              <CreateProductDialog
                trigger={<Button className="flex items-center gap-2">Create Product</Button>}
                networks={safeActiveNetworks}
                wallets={safeWallets}
                supportedCurrencies={SUPPORTED_CURRENCIES}
                defaultCurrency={DEFAULT_CURRENCY}
              />
            </Suspense>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {products.map((product) => {
                return (
                  <Suspense
                    key={product.id}
                    fallback={<div className="h-64 bg-muted animate-pulse rounded-md" />}
                  >
                    <Card className="flex flex-col h-full transition-all duration-200 hover:shadow-lg hover:scale-[1.02] hover:border-blue-200 dark:hover:border-blue-800">
                      <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
                        <div className="space-y-1">
                          <h3 className="font-semibold text-lg">{product.name}</h3>
                          <p className="text-sm text-muted-foreground">{product.description}</p>
                        </div>
                        <Suspense
                          fallback={<div className="h-8 w-8 bg-muted animate-pulse rounded-md" />}
                        >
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
                                networks={safeActiveNetworks}
                                wallets={safeWallets}
                                supportedCurrencies={SUPPORTED_CURRENCIES}
                                defaultCurrency={DEFAULT_CURRENCY}
                              />
                              <DeleteProductButton productId={product.id} />
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </Suspense>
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
                                {
                                  CURRENCY_SYMBOLS[
                                    product.prices?.[0]?.currency as keyof typeof CURRENCY_SYMBOLS
                                  ]
                                }
                              </>
                            ) : (
                              <>
                                {
                                  CURRENCY_SYMBOLS[
                                    product.prices?.[0]?.currency as keyof typeof CURRENCY_SYMBOLS
                                  ]
                                }
                                {((product.prices?.[0]?.unit_amount_in_pennies ?? 0) / 100).toFixed(
                                  2
                                )}
                              </>
                            )}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 flex-wrap">
                          {product.active ? (
                            <span className="inline-flex items-center rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-800 dark:bg-green-900 dark:text-green-300">
                              Active
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-800 dark:bg-gray-700 dark:text-gray-300">
                              Draft
                            </span>
                          )}
                          {product.product_tokens
                            ?.filter(
                              (token: ProductTokenResponse) =>
                                token.id && token.network_id && token.token_id && token.active
                            )
                            .map((token: ProductTokenResponse) => {
                              const network = safeActiveNetworks.find(
                                (n) => n.network.id === token.network_id
                              );
                              const tokenInfo = network?.tokens.find(
                                (t: TokenResponse) => t.id === token.token_id
                              );
                              if (!network || !tokenInfo) return null;

                              return (
                                <span
                                  key={`${token.network_id}:${token.token_id}`}
                                  className="inline-flex items-center rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800 dark:bg-blue-900 dark:text-blue-300"
                                >
                                  {network.network.name} {tokenInfo.symbol}
                                </span>
                              );
                            })}
                        </div>
                      </CardContent>
                      <CardFooter className="pt-0">
                        <div className="flex flex-col w-full space-y-2">
                          {product.active && (
                            <div className="flex items-center gap-2">
                              <a
                                href={`/public/prices/${product.prices?.[0]?.id}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-200 text-sm font-medium"
                              >
                                Product Link
                              </a>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-6 w-6 p-0"
                                onClick={() => {
                                  const link = `${window.location.origin}/public/prices/${product.prices?.[0]?.id}`;
                                  navigator.clipboard.writeText(link);
                                }}
                              >
                                <Suspense
                                  fallback={
                                    <div className="h-4 w-4 bg-muted animate-pulse rounded-sm" />
                                  }
                                >
                                  <Copy className="h-4 w-4" />
                                </Suspense>
                              </Button>
                            </div>
                          )}

                          {!product.active && (
                            <Suspense
                              fallback={
                                <div className="h-8 w-full bg-muted animate-pulse rounded-md" />
                              }
                            >
                              <PublishProductDialog productId={product.id} />
                            </Suspense>
                          )}
                        </div>
                      </CardFooter>
                    </Card>
                  </Suspense>
                );
              })}
            </div>
          </>
        )}
      </div>

      {productsData && (
        <div className="mt-8 pt-4">
          <Suspense fallback={<div className="h-10 w-full bg-muted animate-pulse rounded-md" />}>
            <ProductsPagination pageData={productsData} />
          </Suspense>
        </div>
      )}
    </div>
  );
}
