import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/session';
import { CircleAPI } from '@/services/cyphera-api/circle';

/**
 * Get Circle user by ID
 *
 * Retrieves a Circle user's credentials from the backend database
 * to allow authentication with the Circle SDK.
 */
export async function GET(request: Request, { params }: { params: { userId: string } }) {
  try {
    // Ensure the user is authenticated
    await requireAuth();

    // Validate userId parameter
    const userId = params.userId;
    if (!userId) {
      return NextResponse.json(
        {
          error: 'User ID is required',
        },
        { status: 400 }
      );
    }

    // Create Circle API instance
    const circleApi = new CircleAPI();

    // Get user from backend
    const circleUser = await circleApi.getCircleUserById(userId);

    // Return user data
    return NextResponse.json(circleUser, { status: 200 });
  } catch (error) {
    console.error('Error fetching Circle user:', error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Failed to fetch Circle user',
      },
      { status: 500 }
    );
  }
}
