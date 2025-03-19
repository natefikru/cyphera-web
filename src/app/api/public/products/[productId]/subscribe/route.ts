import { getAPI } from '@/lib/api-instance';
import { NextRequest, NextResponse } from 'next/server';

interface RouteParams {
  params: {
    productId: string;
  };
}

/**
 * POST /api/public/products/:productId/subscribe
 * Cyphera API endpoint to handle product subscriptions
 * Forwards the request to the internal API
 */
export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { productId } = params;

    if (!productId) {
      return NextResponse.json({ success: false, message: 'Missing product ID' }, { status: 400 });
    }

    // Parse request body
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

    // Extract the required fields from the request body
    // TODO: Add product_token_id back in
    // const { subscriber_address, product_token_id, delegation } = body;
    const { subscriber_address, delegation } = body;

    // Validate required fields
    if (!subscriber_address) {
      return NextResponse.json(
        { success: false, message: 'Missing subscriber_address' },
        { status: 400 }
      );
    }

    // if (!product_token_id) {
    //   return NextResponse.json(
    //     { success: false, message: 'Missing product_token_id' },
    //     { status: 400 }
    //   );
    // }

    if (!delegation) {
      return NextResponse.json({ success: false, message: 'Missing delegation' }, { status: 400 });
    }

    try {
      const api = await getAPI();

      // Process the delegation to handle any BigInt values that might be present
      // Custom serializer to prevent BigInt issues
      const replaceBigInt = (key: string, value: any): any => {
        if (typeof value === 'bigint') {
          return value.toString();
        }
        return value;
      };

      // Preprocess the delegation to ensure BigInt values are handled properly
      const processedDelegation = JSON.parse(JSON.stringify(delegation, replaceBigInt));

      // Call the service with the correct parameters and processed delegation
      const subscriptionResult = await api.subscribe.submitSubscription(
        productId,
        processedDelegation,
        subscriber_address
      );

      // Return the response directly
      return NextResponse.json(subscriptionResult);
    } catch (error) {
      console.error('Error calling subscription service:', error);
      return NextResponse.json(
        {
          success: false,
          message: error instanceof Error ? error.message : 'Error processing subscription',
        },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('Unexpected error:', error);
    return NextResponse.json(
      { success: false, message: 'An unexpected error occurred' },
      { status: 500 }
    );
  }
}
