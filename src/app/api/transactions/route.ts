import { NextRequest, NextResponse } from 'next/server';
import { getAPIContextFromSession } from '@/lib/cyphera-api/server-api';
import { requireAuth } from '@/lib/auth/require-auth';

/**
 * GET /api/transactions
 * Gets Cyphera transactions (subscription events) for the current account with pagination
 */
export async function GET(request: NextRequest) {
  try {
    await requireAuth();

    const { searchParams } = new URL(request.url);
    const page = searchParams.get('page') || undefined;
    const limit = searchParams.get('limit') || undefined;

    const { api, userContext } = await getAPIContextFromSession(request);
    const result = await api.transactions.getTransactions(userContext, {
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
    });

    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
    console.error('Error getting transactions:', error);
    const message = error instanceof Error ? error.message : 'Failed to get transactions';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
