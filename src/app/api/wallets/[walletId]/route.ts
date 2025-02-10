import { NextResponse } from 'next/server';
import { getAPI } from '@/lib/api-instance';
import { requireAuth } from '@/lib/session';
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
    await requireAuth();
    const body = (await request.json()) as UpdateWalletRequest;

    const api = await getAPI();
    const wallet = await api.wallets.updateWallet(params.walletId, body);

    return NextResponse.json(wallet);
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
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
    await requireAuth();
    const api = await getAPI();
    await api.wallets.deleteWallet(params.walletId);

    // Return 204 No Content for successful deletion
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
    console.error('Error deleting wallet:', error);
    return NextResponse.json({ error: 'Failed to delete wallet' }, { status: 500 });
  }
}
