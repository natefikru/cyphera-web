import { NextResponse } from 'next/server';
import { getAPI } from '@/lib/api-instance';
import { requireAuth } from '@/lib/session';

/**
 * POST /api/circle/users/{userId}/token
 * Creates a user token for Circle API operations
 */
export async function POST(request: Request, { params }: { params: { userId: string } }) {
  try {
    // Ensure user is authenticated
    await requireAuth();

    // Get userId from path params
    const { userId } = params;

    if (!userId) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    // Get API client
    const api = await getAPI();

    // Call Circle API to create user token
    const tokenResponse = await api.circle.createUserToken(userId);

    return NextResponse.json(tokenResponse);
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    console.error('Error creating user token:', error);
    const errorMessage = error instanceof Error ? error.message : 'Failed to create user token';

    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
