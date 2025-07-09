import { NextRequest, NextResponse } from 'next/server';
import { sessionStore } from '@/lib/auth/session-store';

/**
 * GET /api/debug/session
 * Debug endpoint to check session store status
 */
export async function GET(request: NextRequest) {
  try {
    // Get session ID from cookie
    const sessionId = request.cookies.get('cyphera-session')?.value;
    
    // Get all session store stats
    const stats = sessionStore.getStats();
    
    // Try to get the session if we have an ID
    let sessionData = null;
    if (sessionId) {
      sessionData = sessionStore.getSession(sessionId);
    }
    
    const debugInfo = {
      timestamp: new Date().toISOString(),
      cookies: {
        hasCypheraSession: !!sessionId,
        sessionIdPreview: sessionId ? sessionId.substring(0, 20) + '...' : null,
      },
      sessionStore: {
        stats,
        currentSessionValid: !!sessionData,
        sessionExpired: sessionData ? Date.now() > sessionData.expires_at : null,
      },
      environment: {
        nodeEnv: process.env.NODE_ENV,
        runtime: process.env.NEXT_RUNTIME || 'nodejs',
      },
    };
    
    return NextResponse.json(debugInfo);
    
  } catch (error) {
    console.error('❌ Debug session endpoint failed:', error);
    
    return NextResponse.json(
      { error: 'Debug failed', message: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
} 