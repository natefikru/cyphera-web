import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/session';
import { CircleAPI } from '@/services/cyphera-api/circle';

/**
 * Store Circle user data in our backend
 *
 * Note: This endpoint is only used to store user data in our backend.
 * The actual user creation and PIN setup happens on the client side using the Circle SDK.
 * This is for caching/historical purposes only.
 */
export async function POST(request: Request) {
  try {
    // Ensure the user is authenticated
    await requireAuth();

    // Parse the request body
    const body = (await request.json()) as {
      token: string;
      encryptionKey: string;
      userId: string; // Get this from SDK response
    };

    // Create Circle API instance
    const circleApi = new CircleAPI();

    // Store the user data in our backend
    const user = await circleApi.registerCircleUser(body.token, body.encryptionKey);

    return NextResponse.json(user, { status: 200 });
  } catch (error) {
    console.error('Error storing Circle user data:', error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Failed to store Circle user data',
      },
      { status: 500 }
    );
  }
}
