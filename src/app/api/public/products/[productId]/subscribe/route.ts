import { getAPIContext } from '@/lib/cyphera-api/server-api';
import { NextRequest, NextResponse } from 'next/server';

interface RouteParams {
  params: {
    productId: string;
  };
}

/**
 * POST /api/public/products/:productId/subscribe
 * Public Cyphera API endpoint to handle product subscriptions.
 * Uses the API Key for authentication.
 */
export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { productId } = params;
    if (!productId) {
      return NextResponse.json({ success: false, message: 'Missing product ID' }, { status: 400 });
    }

    let body;
    try {
      body = await request.json();
    } catch (error) {
      console.error('Invalid JSON in request body', error);
      return NextResponse.json(
        { success: false, message: 'Invalid request body' },
        { status: 400 }
      );
    }

    const { subscriber_address, product_token_id, delegation, token_amount } = body;

    // Keep validation
    if (!subscriber_address) {
      return NextResponse.json(
        { success: false, message: 'Missing subscriber_address' },
        { status: 400 }
      );
    }
    if (!product_token_id) {
      return NextResponse.json(
        { success: false, message: 'Missing product_token_id' },
        { status: 400 }
      );
    }
    if (!delegation) {
      return NextResponse.json({ success: false, message: 'Missing delegation' }, { status: 400 });
    }
    if (!token_amount || typeof token_amount !== 'string') {
      return NextResponse.json(
        { success: false, message: 'Invalid token amount' },
        { status: 400 }
      );
    }

    // Although this is a public endpoint using an API Key,
    // getAPIContext still provides the initialized API client instance.
    // We just don't need the userContext part for this specific call.
    const { api } = await getAPIContext();

    // Custom serializer for BigInt
    const replaceBigInt = (key: string, value: unknown): string | unknown => {
      if (typeof value === 'bigint') {
        return value.toString();
      }
      return value;
    };
    const processedDelegation = JSON.parse(JSON.stringify(delegation, replaceBigInt));

    // Call the service method (which uses public headers internally)
    const subscriptionResult = await api.subscribe.submitSubscription(
      productId,
      product_token_id,
      token_amount,
      processedDelegation,
      subscriber_address
    );

    // Determine status based on success flag from the service
    const status = subscriptionResult.success ? 200 : 400; // Or 500 if service indicates server error?
    return NextResponse.json(subscriptionResult, { status });
  } catch (error) {
    // Catch errors from getAPIContext or unexpected issues
    console.error('Error in subscribe endpoint:', error);
    const message = error instanceof Error ? error.message : 'Failed to process subscription';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
