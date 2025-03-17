import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    // Parse the request body
    const body = await request.json();
    const { address, blockchain, usdc = true } = body;

    // Validate required fields
    if (!address) {
      return NextResponse.json({ success: false, message: 'Address is required' }, { status: 400 });
    }

    if (!blockchain) {
      return NextResponse.json(
        { success: false, message: 'Blockchain is required' },
        { status: 400 }
      );
    }

    // Get Circle API key from environment variables
    const apiKey = process.env.CIRCLE_API_KEY;
    if (!apiKey) {
      console.error('CIRCLE_API_KEY is not defined in environment variables');
      return NextResponse.json(
        { success: false, message: 'Server configuration error' },
        { status: 500 }
      );
    }

    // Make request to Circle API
    const options = {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        usdc,
        blockchain,
        address,
      }),
    };

    const response = await fetch('https://api.circle.com/v1/faucet/drips', options);

    // Handle different response types
    if (response.ok) {
      let responseData;

      // Check if there's a response body
      const responseText = await response.text();
      if (responseText) {
        try {
          responseData = JSON.parse(responseText);
        } catch {
          // If response is not JSON but status is OK, it's still a success
          console.log('Response is not JSON but status is OK:', responseText);
        }
      }

      return NextResponse.json({
        success: true,
        message: 'Tokens requested successfully',
        data: responseData,
      });
    } else {
      // Handle error responses
      let errorMessage = 'Failed to request tokens from Circle API';
      let errorData;

      try {
        const errorResponse = await response.text();
        if (errorResponse) {
          try {
            errorData = JSON.parse(errorResponse);
            errorMessage = errorData.message || errorMessage;
          } catch (error) {
            console.error('Error parsing error response:', error);
          }
        }
      } catch (error) {
        console.error('Error reading error response:', error);
      }

      console.error(`Circle API error (${response.status}):`, errorMessage, errorData);

      return NextResponse.json(
        {
          success: false,
          message: errorMessage,
          data: errorData,
        },
        { status: response.status }
      );
    }
  } catch (error) {
    console.error('Unexpected error in faucet API:', error);
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'An unexpected error occurred',
      },
      { status: 500 }
    );
  }
}
