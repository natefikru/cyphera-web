import { NextRequest, NextResponse } from 'next/server';

/**
 * POST handler for product subscription
 * This API route forwards subscription requests to the Go backend
 */
export async function POST(request: NextRequest, { params }: { params: { productId: string } }) {
  try {
    // Get the product ID from URL params
    const { productId } = params;

    if (!productId) {
      return NextResponse.json(
        { success: false, message: 'Product ID is required' },
        { status: 400 }
      );
    }

    // Parse the request body
    const body = await request.json();

    // Validate required fields in the request
    if (!body.subscriber_address) {
      return NextResponse.json(
        { success: false, message: 'Subscriber address is required' },
        { status: 400 }
      );
    }

    if (!body.product_token_id) {
      return NextResponse.json(
        { success: false, message: 'Product token ID is required' },
        { status: 400 }
      );
    }

    // Note that delegation field is now optional
    // If it's missing, this is a simplified subscription request
    if (!body.delegation) {
      console.log('📝 API: Simplified subscription request without delegation');
      // Create a placeholder delegation to satisfy the backend
      body.delegation = {
        type: 'simplified',
        placeholder: true,
      };
    } else {
      console.log('📝 API: Regular subscription request with delegation');
    }

    // Get the Cyphera API URL from environment variables
    const cypheraApiUrl = process.env.CYPHERA_API_BASE_URL;
    if (!cypheraApiUrl) {
      console.error('❌ API: CYPHERA_API_BASE_URL is not defined in environment variables');
      return NextResponse.json(
        { success: false, message: 'Server configuration error' },
        { status: 500 }
      );
    }

    // Get the API key from environment variables
    const apiKey = process.env.CYPHERA_API_KEY;
    if (!apiKey) {
      console.error('❌ API: CYPHERA_API_KEY is not defined in environment variables');
      return NextResponse.json(
        { success: false, message: 'Server configuration error' },
        { status: 500 }
      );
    }

    // Forward the request to the Go backend
    console.log(
      `📤 API: Forwarding subscription request to ${cypheraApiUrl}/api/v1/admin/public/products/${productId}/subscribe`
    );
    console.log('Request payload:', body);
    const response = await fetch(
      `${cypheraApiUrl}/api/v1/admin/public/products/${productId}/subscribe`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': apiKey,
        },
        body: JSON.stringify(body),
      }
    );

    // Parse the response
    const responseText = await response.text();
    let responseData;

    try {
      if (responseText) {
        responseData = JSON.parse(responseText);
        console.log('📥 API: Received response:', responseData);
      }
    } catch (error) {
      console.error('❌ API: Error parsing response:', error);
    }

    // Return the response from the backend
    if (response.ok) {
      console.log('✅ API: Subscription request successful');
      return NextResponse.json({
        success: true,
        message: responseData?.message || 'Subscription created successfully',
        data: responseData,
      });
    } else {
      // Handle error responses
      const errorMessage = responseData?.message || 'Failed to create subscription';
      console.error(`❌ API: Backend error (${response.status}):`, errorMessage, responseData);

      return NextResponse.json(
        {
          success: false,
          message: errorMessage,
          data: responseData,
        },
        { status: response.status }
      );
    }
  } catch (error) {
    console.error('❌ API: Unexpected error in subscribe API:', error);
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'An unexpected error occurred',
      },
      { status: 500 }
    );
  }
}
