import { getSession } from '@auth0/nextjs-auth0';
import { NextResponse } from 'next/server';
import { getAPI, updateAPISession } from '@/lib/api-instance';
import type { CreateWalletRequest } from '@/types/api';

/**
 * POST /api/wallets
 * Creates a new wallet for the authenticated account
 */
export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session?.user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const body = (await request.json()) as CreateWalletRequest;

    updateAPISession(session);
    const api = getAPI();
    const wallet = await api.wallets.createWallet(body);

    return NextResponse.json(wallet);
  } catch (error) {
    console.error('Error creating wallet:', error);
    return NextResponse.json({ error: 'Failed to create wallet' }, { status: 500 });
  }
}
