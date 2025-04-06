import { NextResponse } from 'next/server';
import { getAPI } from '@/lib/api-instance';
import { requireAuth } from '@/lib/session';

/**
 * POST /api/circle/wallets
 * Creates Circle wallets
 */
export async function POST(request: Request) {
  try {
    await requireAuth();
    const body = await request.json();

    if (
      !body.idempotency_key ||
      !body.blockchains ||
      body.blockchains.length === 0 ||
      !body.user_token
    ) {
      return NextResponse.json(
        { error: 'Invalid request. Required fields: idempotency_key, blockchains, user_token' },
        { status: 400 }
      );
    }

    const api = await getAPI();
    const createResponse = await api.circle.createWallets(body);

    return NextResponse.json(createResponse);
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
    console.error('Error creating Circle wallets:', error);
    return NextResponse.json({ error: 'Failed to create Circle wallets' }, { status: 500 });
  }
}
