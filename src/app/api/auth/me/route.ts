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
    
    console.log('🔍 [Session Validation] Request details:', {
      hasSessionCookie: !!sessionId,
      sessionIdPreview: sessionId ? sessionId.substring(0, 20) + '...' : 'none',
      pathname: request.nextUrl.pathname
    });
    
    if (!sessionId) {
      console.log('❌ [Session Validation] No session cookie found');
      return NextResponse.json(
        { error: 'No session found' },
        { status: 401 }
      );
    }

    // Get session from store
    const session = sessionStore.getSession(sessionId);
    
    console.log('🔍 [Session Validation] Session lookup result:', {
      sessionFound: !!session,
      sessionExpired: session ? Date.now() > session.expires_at : 'n/a',
      storeStats: sessionStore.getStats()
    });
    
    if (!session) {
      console.log('❌ [Session Validation] Invalid or expired session');
      return NextResponse.json(
        { error: 'Invalid session' },
        { status: 401 }
      );
    }

    console.log('✅ [Session Validation] Valid session found for user:', session.email);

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
    console.error('❌ [Session Validation] Failed:', error);
    
    return NextResponse.json(
      { error: 'Session validation failed' },
      { status: 500 }
    );
  }
} 