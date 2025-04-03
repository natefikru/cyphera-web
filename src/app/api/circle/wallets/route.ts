import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/session';
import { CircleAPI } from '@/services/cyphera-api/circle';
import { getAPI } from '@/lib/api-instance';
import { CreateWalletRequest } from '@/types/api';

/**
 * Get cached Circle wallet information from our backend
 *
 * Note: This endpoint is only used to retrieve stored wallet data.
 * Direct Circle SDK interactions happen on the client side.
 */
export async function GET() {
  try {
    // Ensure the user is authenticated
    await requireAuth();

    // Create Circle API instance to access our cached data
    const circleApi = new CircleAPI();

    // Get wallets from our database
    const wallets = await circleApi.getCircleWallets();

    return NextResponse.json(
      {
        data: wallets,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error fetching stored Circle wallets:', error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Failed to fetch stored Circle wallets',
      },
      { status: 500 }
    );
  }
}

/**
 * Store a Circle wallet in our unified wallet database
 *
 * Note: This endpoint is only used to store wallet data in our backend.
 * The actual wallet creation happens on the client side using the Circle SDK.
 * This endpoint just records the result for caching/historical purposes.
 */
export async function POST(request: Request) {
  try {
    // Ensure the user is authenticated
    await requireAuth();

    // Parse the request body with data from the SDK response
    const body = (await request.json()) as {
      circleWalletId: string;
      address: string;
      nickname?: string;
      circleUserId: string;
      chainId: number;
      state: string;
      wallet_type: string;
    };

    // Create API instance
    const api = await getAPI();

    // Store the wallet data in our unified wallet database
    const walletRequest: CreateWalletRequest = {
      wallet_type: body.wallet_type,
      wallet_address: body.address,
      network_type: 'evm',
      nickname: body.nickname || '',
      is_primary: false,
      verified: true,
      circleWalletID: body.circleWalletId,
      circleUserID: body.circleUserId,
      chainID: body.chainId,
      state: body.state,
    };

    const wallet = await api.wallets.createWallet(walletRequest);

    return NextResponse.json(wallet, { status: 201 });
  } catch (error) {
    console.error('Error storing Circle wallet data:', error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Failed to store Circle wallet data',
      },
      { status: 500 }
    );
  }
}
