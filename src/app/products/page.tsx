import { redirect } from 'next/navigation';
import { MainSidebar } from '@/components/layout/main-sidebar';
import { Button } from '@/components/ui/button';
import { Package, MoreHorizontal } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { getServerSession } from '@/lib/session';
import { getAPI } from '@/lib/api-instance';
import { CreateProductDialog } from '@/components/products/create-product-dialog';
import { EditProductDialog } from '@/components/products/edit-product-dialog';
import { DeleteProductButton } from '@/components/products/delete-product-button';
import { PublishProductDialog } from '@/components/products/publish-product-dialog';
import { formatProductInterval, formatProductType } from '@/lib/utils/products';
import { getActiveNetworkOptions } from '@/lib/utils/networks';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { ProductsPagination } from '@/components/products/products-pagination';
import { ProductsRefreshHandler } from '@/components/products/products-refresh-handler';

export const dynamic = 'force-dynamic'; // Opt out of static rendering

const ITEMS_PER_PAGE = 10;

async function getProducts(page: number = 1) {
  const session = await getServerSession();
  if (!session?.user) {
    redirect('/');
  }

  const api = await getAPI();
  const products = await api.products.getProducts({
    limit: ITEMS_PER_PAGE,
    offset: (page - 1) * ITEMS_PER_PAGE,
  });
  return products;
}

async function getNetworksWithTokens() {
  const session = await getServerSession();
  if (!session?.user) {
    redirect('/');
  }
  const api = await getAPI();
  const networks = await api.networks.getNetworksWithTokens();
  return networks;
}

async function getWallets() {
  const session = await getServerSession();
  if (!session?.user) {
    redirect('/');
  }
  const api = await getAPI();
  const wallets = await api.wallets.listWallets();
  return wallets;
}

export default async function ProductsPage({ searchParams }: { searchParams: { page?: string } }) {
  const currentPage = Number(searchParams.page) || 1;
  const { products, hasMore, total } = await getProducts(currentPage);
  const networkData = await getNetworksWithTokens();
  const activeNetworks = getActiveNetworkOptions(networkData);
  const wallets = await getWallets();

  const startItem = (currentPage - 1) * ITEMS_PER_PAGE + 1;
  const endItem = Math.min(currentPage * ITEMS_PER_PAGE, total);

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
              />
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {products.map((product) => (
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
                          {!product.active && (
                            <>
                              <EditProductDialog
                                product={product}
                                networks={activeNetworks}
                                wallets={wallets}
                              />
                              <DeleteProductButton productId={product.id} />
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex justify-between items-center">
                        <div className="space-y-1">
                          <p className="text-sm font-medium">
                            {formatProductType(product.product_type)}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {formatProductInterval(product)}
                          </p>
                        </div>
                        <p className="text-lg font-semibold">
                          ${(product.price_in_pennies / 100).toFixed(2)}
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
                            (token) =>
                              token.id && token.network_id && token.token_id && token.active
                          )
                          .map((token) => {
                            const network = networkData.find((n) => n.id === token.network_id);
                            const tokenInfo = network?.tokens.find((t) => t.id === token.token_id);
                            if (!network || !tokenInfo) return null;

                            return (
                              <span
                                key={`${token.network_id}:${token.token_id}`}
                                className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-100 w-fit"
                              >
                                {network.name} {tokenInfo.symbol}
                              </span>
                            );
                          })}
                      </div>
                    </CardContent>
                    <CardFooter className="mt-auto pt-6 flex justify-between">
                      {!product.active && <PublishProductDialog productId={product.id} />}
                      {product.active && (
                        <a
                          href={`/public/products/${product.id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hover:underline text-blue-600 dark:text-blue-400 text-sm"
                        >
                          Subscription Link →
                        </a>
                      )}
                    </CardFooter>
                  </Card>
                ))}
              </div>
            </>
          )}
        </div>
        <div className="container mx-auto px-8 pb-8">
          <ProductsPagination
            currentPage={currentPage}
            hasMore={hasMore}
            startItem={startItem}
            endItem={endItem}
            total={total}
          />
        </div>
      </main>
    </div>
  );
}
