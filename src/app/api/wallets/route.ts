import { getAPIContextFromSession } from '@/lib/cyphera-api/server-api';
import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth/require-auth';

/**
 * GET /api/wallets
 * Gets all wallets for the current account
 */
export async function GET(request: NextRequest) {
  try {
    await requireAuth();
    const { api, userContext } = await getAPIContextFromSession(request);
    const wallets = await api.wallets.listWallets(userContext);
    return NextResponse.json(wallets);
  } catch (error) {
    console.error('Error fetching wallets:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'An unknown error occurred' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/wallets
 * Creates a new wallet
 */
export async function POST(request: NextRequest) {
  try {
    await requireAuth();
    const data = await request.json();

    if (!data.nickname) {
      return NextResponse.json({ error: 'Wallet nickname is required' }, { status: 400 });
    }

    const { api, userContext } = await getAPIContextFromSession(request);
    const wallet = await api.wallets.createWallet(userContext, data);

    return NextResponse.json(wallet);
  } catch (error) {
    console.error('Error creating wallet:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'An unknown error occurred' },
      { status: 500 }
    );
  }
}
