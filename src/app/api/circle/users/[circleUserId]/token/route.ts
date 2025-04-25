import { NextResponse } from 'next/server';
import { getAPIContext } from '@/lib/cyphera-api/server-api';
import { requireAuth } from '@/lib/auth/require-auth';

/**
 * POST /api/circle/users/{circleUserId}/token
 * Creates a Circle user token.
 * Calls the backend service which uses an Admin API Key.
 */
export async function POST(request: Request, { params }: { params: { circleUserId: string } }) {
  try {
    await requireAuth();

    const { circleUserId } = params;
    if (!circleUserId) {
      return NextResponse.json({ error: 'User ID is required in path' }, { status: 400 });
    }

    const { userContext } = await getAPIContext();
    const workspaceId = userContext?.workspace_id;
    if (!workspaceId) {
      return NextResponse.json({ error: 'Workspace ID is required in context' }, { status: 400 });
    }

    const { api } = await getAPIContext();

    // Call createUserToken service method
    const tokenResponse = await api.circle.createUserToken(workspaceId, {
      external_user_id: circleUserId,
    });

    return NextResponse.json(tokenResponse);
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
    console.error('Error creating Circle user token:', error);
    const message = error instanceof Error ? error.message : 'Failed to create Circle user token';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
