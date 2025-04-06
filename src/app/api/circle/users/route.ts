import { NextResponse } from 'next/server';
import { getAPI } from '@/lib/api-instance';
import { requireAuth } from '@/lib/session';

/**
 * POST /api/circle/users
 * Creates a new Circle user with PIN authentication using the provided external user ID
 */
export async function POST(request: Request) {
  try {
    // Ensure user is authenticated
    await requireAuth();

    // Get external_user_id from the request body
    const { external_user_id } = await request.json();
    if (!external_user_id) {
      return NextResponse.json(
        { error: 'External user ID is required in the request body' },
        { status: 400 }
      );
    }

    const api = await getAPI();
    const userResponse = await api.circle.createUser(external_user_id);

    return NextResponse.json(userResponse);
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
    console.error('Error creating Circle user:', error);
    return NextResponse.json({ error: 'Failed to create Circle user' }, { status: 500 });
  }
}
