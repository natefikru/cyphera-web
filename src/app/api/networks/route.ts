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

    // Parse boolean params (defaulting to fetch all if params not provided or invalid)
    const isActive = true;
    const isTestnet = testnetParam === 'false';

    // Prepare params for the API call
    const apiParams = {
      active: isActive,
      testnet: isTestnet,
    };

    // Call the public API method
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
