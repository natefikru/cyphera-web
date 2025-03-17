import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const { address, blockchain } = await req.json();

    if (!address) {
      return NextResponse.json(
        { message: 'Address is required' },
        { status: 400 }
      );
    }

    if (!blockchain) {
      return NextResponse.json(
        { message: 'Blockchain is required' },
        { status: 400 }
      );
    }

    // Log the API key (masked for security)
    const apiKey = process.env.CIRCLE_API_KEY || '';
    
    if (!apiKey) {
      console.error('CIRCLE_API_KEY is not set in environment variables');
      return NextResponse.json(
        { message: 'API key configuration error' },
        { status: 500 }
      );
    }

    // Make request to Circle API
    const url = 'https://api.circle.com/v1/faucet/drips';
    const options = {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        // Circle API expects Bearer format
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        blockchain,
        address,
        usdc: true,
      }),
    };
    
    try {
      const response = await fetch(url, options);
        
      const responseText = await response.text();
      
      // Handle 204 No Content response (success with no body)
      if (response.status === 204) {
        console.log('Faucet request successful (204 No Content)');
        return NextResponse.json({
          success: true,
          message: 'USDC tokens requested successfully',
          data: {
            address,
            blockchain,
          }
        });
      }
      
      let data;
      try {
        data = JSON.parse(responseText);
      } catch (e) {
        console.error('Failed to parse response as JSON:', e);
        return NextResponse.json(
          { message: 'Invalid response from Circle API' },
          { status: 500 }
        );
      }

      if (!response.ok) {
        console.error('Circle API error:', data);
        return NextResponse.json(
          { message: data.message || 'Failed to request from faucet' },
          { status: response.status }
        );
      }

      return NextResponse.json(data);
    } catch (fetchError) {
      console.error('Fetch error:', fetchError);
      return NextResponse.json(
        { message: 'Error connecting to Circle API' },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('Error in faucet API route:', error);
    return NextResponse.json(
      { message: 'Internal server error' },
      { status: 500 }
    );
  }
} 