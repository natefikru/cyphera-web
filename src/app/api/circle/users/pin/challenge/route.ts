import { NextResponse } from 'next/server';
import { getAPI } from '@/lib/api-instance';
import { requireAuth } from '@/lib/session';

/**
 * POST /api/circle/users/pin/challenge
 * Creates a PIN challenge for setting up a new PIN
 */
export async function POST(request: Request) {
  try {
    // Ensure user is authenticated
    await requireAuth();

    // Get idempotency_key and user_token from the request body
    const { idempotency_key, user_token } = await request.json();

    // Validate required fields
    if (!idempotency_key) {
      return NextResponse.json(
        { error: 'Idempotency key is required in the request body' },
        { status: 400 }
      );
    }

    if (!user_token) {
      return NextResponse.json(
        { error: 'User token is required in the request body' },
        { status: 400 }
      );
    }

    // Get API client
    const api = await getAPI();

    try {
      // Call Circle API to create PIN challenge
      const challengeResponse = await api.circle.createPinChallenge(idempotency_key, user_token);
      return NextResponse.json(challengeResponse);
    } catch (error) {
      console.error('Error creating PIN challenge:', error);
      throw error;
    }
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    console.error('Error creating PIN challenge:', error);

    return NextResponse.json({ error: 'Failed to create PIN challenge' }, { status: 500 });
  }
}
