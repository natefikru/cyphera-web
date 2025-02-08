import { notFound } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatProductType } from '@/lib/utils/products';
import Image from 'next/image';
import { getPublicAPI } from '@/lib/public-api-instance';

export default async function ProductPage({ params }: { params: { productId: string } }) {
  const product = await getPublicAPI().getPublicProduct(params.productId);

  if (!product) {
    notFound();
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-4xl font-bold mb-2">{product.name}</h1>
        <p className="text-lg text-muted-foreground">{product.description}</p>
        {product.image_url && (
          <div className="mt-4 relative w-full h-48 rounded-lg overflow-hidden">
            <Image src={product.image_url} alt={product.name} fill className="object-cover" />
          </div>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Choose Your Payment Option</CardTitle>
        </CardHeader>
        <CardContent className="space-y-8">
          <div>
            <h3 className="text-lg font-medium mb-2">Product Details</h3>
            <p className="text-sm text-muted-foreground mb-4">
              {formatProductType(product.product_type)}
              {product.interval && ` • ${product.interval}`}
              {product.interval_count && product.interval_count > 1
                ? ` (${product.interval_count} ${product.interval}s)`
                : ''}
            </p>
            <p className="text-sm text-muted-foreground">
              {product.merchant_paid_gas ? 'Gas fees covered by merchant' : 'Gas fees not included'}
            </p>
          </div>

          <div>
            <h3 className="text-lg font-medium mb-4">Available Payment Methods</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {product.paymentOptions.map((option) => (
                <div
                  key={option.id}
                  className="p-4 border rounded-lg hover:border-primary transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      {option.token.image_url && (
                        <div className="relative w-6 h-6 rounded-full overflow-hidden">
                          <Image
                            src={option.token.image_url}
                            alt={option.token.symbol}
                            fill
                            className="object-cover"
                          />
                        </div>
                      )}
                      <span className="font-medium">{option.token.symbol}</span>
                    </div>
                    <span className="text-sm bg-secondary text-secondary-foreground px-2 py-1 rounded">
                      {option.network.name}
                    </span>
                  </div>
                  <div className="text-sm text-muted-foreground mb-2">
                    Pay with {option.token.name} ({option.token.symbol}) on {option.network.name}
                  </div>
                  <div className="text-lg font-bold">
                    ${option.price.toLocaleString()} {option.currency}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
