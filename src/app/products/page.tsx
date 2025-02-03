import { getSession } from '@auth0/nextjs-auth0';
import { redirect } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { MainSidebar } from '@/components/layout/main-sidebar';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import { CreateProductDialog } from '@/components/products/create-product-dialog';

interface Product {
  id: string;
  name: string;
  description: string;
  status: 'active' | 'inactive';
}

export default async function ProductsPage() {
  const session = await getSession();

  if (!session?.user) {
    redirect('/');
  }

  // Placeholder products - will be replaced with API call later
  const products: Product[] = [
    {
      id: '1',
      name: 'Product 1',
      description: 'Description for Product 1',
      status: 'active',
    },
    {
      id: '2',
      name: 'Product 2',
      description: 'Description for Product 2',
      status: 'inactive',
    },
  ];

  return (
    <div className="flex h-screen bg-white dark:bg-neutral-900">
      <MainSidebar />
      <main className="flex-1 overflow-y-auto">
        <div className="container mx-auto p-8 space-y-6">
          <div className="flex justify-between items-center">
            <h1 className="text-3xl font-bold">Products</h1>
            <CreateProductDialog
              trigger={
                <Button className="flex items-center gap-2">
                  <Plus className="h-4 w-4" />
                  Add Product
                </Button>
              }
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((product) => (
              <Card key={product.id} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <CardTitle className="text-xl font-semibold flex items-center justify-between">
                    {product.name}
                    <span
                      className={`text-sm px-2 py-1 rounded-full ${
                        product.status === 'active'
                          ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100'
                          : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-100'
                      }`}
                    >
                      {product.status}
                    </span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">{product.description}</p>
                  <div className="mt-4 flex gap-2">
                    <Button variant="outline" size="sm">
                      Edit
                    </Button>
                    <Button variant="outline" size="sm">
                      View Details
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {products.length === 0 && (
            <Card className="w-full">
              <CardContent className="flex flex-col items-center justify-center py-12">
                <p className="text-muted-foreground text-center mb-4">
                  No products found. Click the button above to add your first product.
                </p>
                <CreateProductDialog
                  trigger={
                    <Button className="flex items-center gap-2">
                      <Plus className="h-4 w-4" />
                      Add Your First Product
                    </Button>
                  }
                />
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}
