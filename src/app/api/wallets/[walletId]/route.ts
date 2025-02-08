import { getSession } from '@auth0/nextjs-auth0';
import { NextResponse } from 'next/server';
import { getAPI, updateAPISession } from '@/lib/api-instance';
import type { UpdateWalletRequest } from '@/types/api';

interface RouteParams {
  params: {
    walletId: string;
  };
}

/**
 * PUT /api/wallets/[walletId]
 * Updates a specific wallet by ID
 */
export async function PUT(request: Request, { params }: RouteParams) {
  try {
    const session = await getSession();
    if (!session?.user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const body = (await request.json()) as UpdateWalletRequest;

    updateAPISession(session);
    const api = getAPI();
    const wallet = await api.wallets.updateWallet(params.walletId, body);

    return NextResponse.json(wallet);
  } catch (error) {
    console.error('Error updating wallet:', error);
    return NextResponse.json({ error: 'Failed to update wallet' }, { status: 500 });
  }
}

/**
 * DELETE /api/wallets/[walletId]
 * Deletes a specific wallet by ID
 */
export async function DELETE(_: Request, { params }: RouteParams) {
  try {
    const session = await getSession();
    if (!session?.user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    updateAPISession(session);
    const api = getAPI();
    await api.wallets.deleteWallet(params.walletId);

    // Return 204 No Content for successful deletion
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error('Error deleting wallet:', error);
    return NextResponse.json({ error: 'Failed to delete wallet' }, { status: 500 });
  }
}
