import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth/require-auth';
import { getAPIContext } from '@/lib/cyphera-api/server-api';

/**
 * GET handler for networks endpoint
 * Fetches all networks with their tokens from the API
 */
export async function GET() {
  try {
    // Verify user is authenticated
    await requireAuth();

    // Get API client and user context
    const { api, userContext } = await getAPIContext();
    // Pass userContext to the API call
    const networks = await api.networks.getNetworksWithTokens(userContext);

    // Return networks as JSON
    return NextResponse.json(networks);
  } catch (error: any) {
    console.error('Networks API error:', error);

    return NextResponse.json(
      { error: error.message || 'Failed to fetch networks' },
      { status: 500 }
    );
  }
}
