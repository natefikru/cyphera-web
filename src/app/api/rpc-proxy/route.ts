import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Ensure this is treated as a dynamic route
export const dynamic = 'force-dynamic';

// The actual Infura RPC endpoint URL for Sepolia
const INFURA_API_KEY = process.env.INFURA_API_KEY;
const SEPOLIA_RPC_URL = `https://sepolia.infura.io/v3/${INFURA_API_KEY}`;

export async function POST(request: NextRequest) {
  if (!INFURA_API_KEY) {
    console.error('INFURA_API_KEY is not set in environment variables.');
    return NextResponse.json(
      { error: 'Server configuration error: INFURA_API_KEY is missing.' },
      { status: 500 }
    );
  }

  try {
    // Read the raw JSON-RPC request body from the client
    const requestBody = await request.json();

    // Forward the request to the actual Infura endpoint
    const infuraResponse = await fetch(SEPOLIA_RPC_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        // Forward any other relevant headers if necessary,
        // but avoid forwarding auth headers meant for *your* API.
      },
      body: JSON.stringify(requestBody),
    });

    // Check if the fetch itself failed (network error, etc.)
    if (!infuraResponse.ok) {
      // Try to get error details from Infura's response if possible
      let errorBody = 'Failed to fetch from Infura RPC endpoint.';
      try {
        errorBody = await infuraResponse.text(); // Use text() as it might not be JSON
      } catch {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        // Ignore parsing error, stick with the generic message
      }
      console.error(`Infura request failed with status ${infuraResponse.status}: ${errorBody}`);
      return NextResponse.json(
        { error: `Upstream RPC error: ${infuraResponse.statusText}`, details: errorBody },
        { status: infuraResponse.status } // Return Infura's status code
      );
    }

    // Parse the JSON response from Infura
    const infuraResponseBody = await infuraResponse.json();

    // Send the Infura response back to the client
    return NextResponse.json(infuraResponseBody);
  } catch (error) {
    console.error('Error processing RPC request:', error);
    const errorMessage = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json(
      { error: 'Internal server error processing RPC request', details: errorMessage },
      { status: 500 }
    );
  }
}
