import { NextResponse } from 'next/server';
import { getAPIContext } from '@/lib/cyphera-api/server-api';
import { requireAuth } from '@/lib/auth/require-auth';

/**
 * POST /api/circle/users
 * Creates a new Circle user associated with the workspace.
 * Calls the backend service which uses an Admin API Key.
 */
export async function POST(request: Request) {
  try {
    const { external_user_id } = await request.json();
    if (!external_user_id) {
      return NextResponse.json(
        { error: 'External user ID is required in the request body' },
        { status: 400 }
      );
    }

    // Require frontend auth to get context (like account ID if needed by getAPIContext)
    await requireAuth();

    // Get the API client
    const { api } = await getAPIContext();

    const { userContext } = await getAPIContext();
    const workspaceId = userContext?.workspace_id;
    if (!workspaceId) {
      return NextResponse.json({ error: 'Workspace ID is required in context' }, { status: 400 });
    }

    // Call createUser service method, passing both workspaceId and external_user_id
    const userResponse = await api.circle.createUser(workspaceId, {
      external_user_id: external_user_id,
    });

    return NextResponse.json(userResponse);
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
    console.error('Error creating Circle user:', error);
    const message = error instanceof Error ? error.message : 'Failed to create Circle user';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
