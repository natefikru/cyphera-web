import { NextResponse } from 'next/server';
import { getAPI } from '@/lib/api-instance';
import { requireAuth } from '@/lib/session';
import type { CreateWalletRequest } from '@/types/api';

/**
 * GET /api/wallets
 * Gets all wallets for the current account
 */
export async function GET() {
  try {
    await requireAuth();
    const api = await getAPI();
    const wallets = await api.wallets.listWallets();
    return NextResponse.json(wallets);
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
    console.error('Error getting wallets:', error);
    return NextResponse.json({ error: 'Failed to get wallets' }, { status: 500 });
  }
}

/**
 * POST /api/wallets
 * Creates a new wallet
 */
export async function POST(request: Request) {
  try {
    await requireAuth();
    const body = (await request.json()) as CreateWalletRequest;

    const api = await getAPI();
    const wallet = await api.wallets.createWallet(body);

    return NextResponse.json(wallet);
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
    console.error('Error creating wallet:', error);
    return NextResponse.json({ error: 'Failed to create wallet' }, { status: 500 });
  }
}
