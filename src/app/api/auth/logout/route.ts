import { NextRequest, NextResponse } from 'next/server';
import { sessionStore } from '@/lib/auth/session-store';

/**
 * POST /api/auth/logout
 * Clears the session from memory store and removes the session cookie
 */
export async function POST(request: NextRequest) {
  try {
    // Get session ID from cookie
    const sessionCookie = request.cookies.get('cyphera-session');
    
    if (sessionCookie?.value) {
      // Remove session from memory store
      const deleted = sessionStore.deleteSession(sessionCookie.value);
      
      if (deleted) {
        // Session was found and removed
      } else {
        // Session was not found (may have already expired)
      }
    } else {
      // No session cookie found
    }

    // Create response and clear the session cookie
    const response = NextResponse.json({ message: 'Logged out successfully' });
    
    // Clear the session cookie
    response.cookies.set('cyphera-session', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 0, // Expire immediately
      path: '/',
    });
    
    return response;
    
  } catch (error) {
    console.error('❌ Logout failed:', error);
    return NextResponse.json(
      { error: 'Failed to logout' },
      { status: 500 }
    );
  }
}
