import { NextRequest, NextResponse } from 'next/server';
import { sessionStore } from '@/lib/auth/session-store';

// Simple cache for auth responses (short-lived)
const authCache = new Map<string, { data: any; timestamp: number }>();
const AUTH_CACHE_DURATION = 30 * 1000; // 30 seconds

/**
 * GET /api/auth/me
 * Check if the current user has a valid session
 */
export async function GET(request: NextRequest) {
  try {
    // Get session ID from cookie
    const sessionId = request.cookies.get('cyphera-session')?.value;

    if (!sessionId) {
      return NextResponse.json({ error: 'No session found' }, { status: 401 });
    }

    // Check cache first (for same session)
    const cached = authCache.get(sessionId);
    if (cached && Date.now() - cached.timestamp < AUTH_CACHE_DURATION) {
      return NextResponse.json(cached.data);
    }

    // Get session from store
    const session = sessionStore.getSession(sessionId);

    if (!session) {
      return NextResponse.json({ error: 'Invalid session' }, { status: 401 });
    }

    // Prepare response data
    const responseData = {
      user: {
        id: session.user_id,
        email: session.email,
      },
      account: {
        id: session.account_id,
      },
      workspace: {
        id: session.workspace_id,
      },
    };

    // Cache the response
    authCache.set(sessionId, { data: responseData, timestamp: Date.now() });

    return NextResponse.json(responseData);
  } catch (error) {
    console.error('❌ [Session Validation] Failed:', error);

    return NextResponse.json({ error: 'Session validation failed' }, { status: 500 });
  }
}
