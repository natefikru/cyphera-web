import { NextRequest, NextResponse } from 'next/server';
import { getAPIContextFromSession } from '@/lib/cyphera-api/server-api';
import { requireAuth } from '@/lib/auth/require-auth';

/**
 * GET /api/subscriptions
 * Gets subscriptions for the current account with pagination
 */
export async function GET(request: NextRequest) {
  try {
    await requireAuth();

    const { searchParams } = new URL(request.url);
    const page = searchParams.get('page') || undefined;
    const limit = searchParams.get('limit') || undefined;

    const { api, userContext } = await getAPIContextFromSession(request);
    const result = await api.subscriptions.getSubscriptions(userContext, {
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
    });

    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
    console.error('Error getting subscriptions:', error);
    const message = error instanceof Error ? error.message : 'Failed to get subscriptions';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
