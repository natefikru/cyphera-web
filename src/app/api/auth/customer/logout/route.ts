import { NextRequest, NextResponse } from 'next/server';
import { customerSessionStore } from '@/lib/auth/customer-session-store';
import { apiCache } from '@/lib/cache/api-cache';

/**
 * POST /api/auth/customer/logout
 * Customer logout endpoint that clears customer sessions
 */
export async function POST(request: NextRequest) {
  try {
    // Get customer session ID from cookie
    const sessionCookie = request.cookies.get('cyphera-customer-session');

    if (sessionCookie) {
      // Delete the session from store
      const deleted = customerSessionStore.deleteSession(sessionCookie.value);
      console.log('🔍 [Customer Session Debug] Logout - deleted session:', deleted);
    }

    // Clear API cache for this customer
    apiCache.clear();
    console.log('✅ API cache cleared during customer logout');

    // Create response
    const response = NextResponse.json({ success: true });

    // Clear the customer session cookie
    response.cookies.set('cyphera-customer-session', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 0, // Expire immediately
      path: '/',
    });

    return response;
  } catch (error) {
    console.error('❌ Customer logout failed:', error);

    const message = error instanceof Error ? error.message : 'Failed to logout customer';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
