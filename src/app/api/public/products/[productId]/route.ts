import { NextResponse, NextRequest } from 'next/server';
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

/**
 * POST handler for public product subscription
 * Forwards subscription requests to the backend API
 */
export async function POST(request: NextRequest, { params }: RouteParams) {
  console.log('🔄 PUBLIC API ROUTE: Processing subscription for productId:', params.productId);

  try {
    const { productId } = params;

    if (!productId) {
      return NextResponse.json({ success: false, message: 'Missing product ID' }, { status: 400 });
    }

    // Parse request body
    let body;
    try {
      body = await request.json();
      console.log('📦 PUBLIC API ROUTE: Request body keys:', Object.keys(body));
    } catch (error) {
      console.error('❌ PUBLIC API ROUTE: Invalid JSON in request body', error);
      return NextResponse.json(
        { success: false, message: 'Invalid request body' },
        { status: 400 }
      );
    }

    // Forward to the private API route
    const internalApi = `/api/products/${productId}/subscribe`;
    console.log(`🔄 PUBLIC API ROUTE: Forwarding to internal API: ${internalApi}`);

    try {
      // Create a new request to forward to the internal API
      const internalResponse = await fetch(`${request.nextUrl.origin}${internalApi}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });

      // Get the response from the internal API
      const internalData = await internalResponse.json();

      // Return the response from the internal API
      return NextResponse.json(internalData, { status: internalResponse.status });
    } catch (error) {
      console.error('❌ PUBLIC API ROUTE: Error forwarding to internal API', error);
      return NextResponse.json(
        { success: false, message: 'Error processing subscription' },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('❌ PUBLIC API ROUTE: Unexpected error:', error);
    return NextResponse.json(
      { success: false, message: 'An unexpected error occurred' },
      { status: 500 }
    );
  }
}
