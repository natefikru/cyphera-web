import { NextResponse } from 'next/server';
import type { PublicProductResponse } from '@/types/api';

interface RouteParams {
  params: {
    productId: string;
  };
}

/**
 * GET /api/public/products/:productId
 * Fetches public product information
 */
export async function GET(_request: Request, { params }: RouteParams) {
  try {
    const response = await fetch(
      `${process.env.CYPHERA_API_URL}/products/public/${params.productId}`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': process.env.CYPHERA_API_KEY || '',
        },
      }
    );

    if (!response.ok) {
      if (response.status === 404) {
        return NextResponse.json({ error: 'Product not found' }, { status: 404 });
      }
      throw new Error('Failed to fetch product');
    }

    const product = (await response.json()) as PublicProductResponse;

    // Return sanitized product data
    return NextResponse.json({
      id: product.product_id,
      name: product.name,
      description: product.description,
      product_type: product.product_type,
      interval: product.interval_type,
      interval_count: product.term_length,
      price: product.price_in_pennies / 100, // Convert pennies to dollars
      image_url: product.image_url,
      merchant_paid_gas: product.merchant_paid_gas,
      wallet_address: product.wallet_address,
      paymentOptions:
        product.product_tokens?.map((token) => ({
          id: token.product_token_id,
          network: {
            id: token.network_id,
            name: token.network_name,
            chainId: parseInt(token.network_chain_id, 10),
          },
          token: {
            id: token.token_id,
            address: '', // This will need to be added to the API response
            symbol: token.token_symbol,
            name: token.token_name,
            image_url: token.token_image_url,
          },
          price: product.price_in_pennies / 100,
          currency: 'USD', // Assuming USD for now
          interval: product.interval_type,
          interval_count: product.term_length,
        })) || [],
    });
  } catch (error) {
    console.error('Error fetching product:', error);
    return NextResponse.json({ error: 'Failed to fetch product information' }, { status: 500 });
  }
}
