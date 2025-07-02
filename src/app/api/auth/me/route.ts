import { NextRequest, NextResponse } from 'next/server';
import { sessionStore } from '@/lib/auth/session-store';

/**
 * GET /api/auth/me
 * Check if the current user has a valid session
 */
export async function GET(request: NextRequest) {
  try {
    // Get session ID from cookie
    const sessionId = request.cookies.get('cyphera-session')?.value;
    
    if (!sessionId) {
      return NextResponse.json(
        { error: 'No session found' },
        { status: 401 }
      );
    }

    // Get session from store
    const session = sessionStore.getSession(sessionId);
    
    if (!session) {
      return NextResponse.json(
        { error: 'Invalid session' },
        { status: 401 }
      );
    }

    // Return session data (without sensitive information)
    return NextResponse.json({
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
    });
    
  } catch (error) {
    console.error('❌ Session validation failed:', error);
    
    return NextResponse.json(
      { error: 'Session validation failed' },
      { status: 500 }
    );
  }
} 