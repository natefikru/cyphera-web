import { NextResponse } from 'next/server';
import { getServerSession } from '@/lib/session';
import { getAPI } from '@/lib/api-instance';

/**
 * GET handler for networks endpoint
 * Fetches all networks with their tokens from the API
 */
export async function GET() {
  try {
    // Verify user is authenticated
    const session = await getServerSession();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get API instance and fetch networks
    const api = await getAPI();
    const networks = await api.networks.getNetworksWithTokens();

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
