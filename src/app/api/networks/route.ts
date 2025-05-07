import { NextRequest, NextResponse } from 'next/server';
import { NetworksAPI } from '@/services/cyphera-api/networks';

/**
 * GET handler for public networks endpoint
 * Fetches networks with filtering options (active, testnet)
 */
export async function GET(request: NextRequest) {
  try {
    // Instantiate the NetworksAPI service
    const networksApi = new NetworksAPI();

    // Get query parameters
    const { searchParams } = new URL(request.url);
    const testnetParam = searchParams.get('testnet');

    // Start with mandatory active param
    const apiParams: { active: boolean; testnet?: boolean } = {
      active: true, // Assuming active=true is always desired for this route
    };

    // Only add testnet to params if the query parameter exists
    if (testnetParam !== null) {
      // Convert string 'true' or 'false' to boolean
      apiParams.testnet = testnetParam === 'true';
    }

    // Call the public API method with potentially optional testnet
    const networks = await networksApi.getNetworksWithTokens(apiParams);

    // Return networks as JSON
    // Wrap in { data: ... } to match expected backend structure if needed by frontend
    // Assuming handleResponse in CypheraAPI already returns { data: ... }
    return NextResponse.json(networks);
  } catch (error: any) {
    console.error('Public Networks API route error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch networks' },
      { status: 500 }
    );
  }
}
