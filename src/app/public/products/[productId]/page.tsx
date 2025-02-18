import { notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { getPublicAPI } from '@/lib/public-api-instance';
import { ProductPaymentCard } from '@/components/web3/product-payment-card';
import { ConnectWalletButton } from '@/components/web3/connect-wallet-button';

// Add caching for the page
export const revalidate = 3600; // Revalidate every hour

export default async function ProductPage({ params }: { params: { productId: string } }) {
  const product = await getPublicAPI().getPublicProduct(params.productId);

  if (!product) {
    notFound();
  }

  return (
    <div>
      <div className="flex items-center justify-between p-4 border-b">
        <Link href="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
          <div className="h-5 w-6 bg-black dark:bg-white rounded-br-lg rounded-tr-sm rounded-tl-lg rounded-bl-sm flex-shrink-0" />
          <span className="font-medium">Cyphera</span>
        </Link>
        <ConnectWalletButton />
      </div>

      <div className="max-w-4xl mx-auto p-8 space-y-8">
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

        <ProductPaymentCard product={product} />
      </div>
    </div>
  );
}
