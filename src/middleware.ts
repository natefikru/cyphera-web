import { getSession } from '@auth0/nextjs-auth0/edge';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { CypheraAPI } from '@/services/api';

/**
 * Middleware to handle authentication and routing logic
 * - Protects routes based on authentication status
 * - Manages onboarding flow
 * - Handles redirects based on user state
 */
export async function middleware(request: NextRequest) {
  // Skip middleware for Auth0 routes
  if (request.nextUrl.pathname.startsWith('/api/auth/')) {
    return NextResponse.next();
  }

  // Get the session and initialize API client
  const res = new NextResponse();
  const session = await getSession(request, res);
  const api = new CypheraAPI();

  // Handle root path differently
  if (request.nextUrl.pathname === '/') {
    if (session?.user) {
      api.setRequestData(session);
      const fullAccountData = await api.getAccount();
      session.user.account_data = fullAccountData;

      // Route based on onboarding status
      if (!fullAccountData.account.finished_onboarding) {
        return NextResponse.redirect(new URL('/register', request.url));
      }
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
    return NextResponse.next();
  }

  // Require authentication for all other routes
  if (!session?.user) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  // Set up API client with session data
  api.setRequestData(session);
  const fullAccountData = await api.getAccount();
  session.user.account_data = fullAccountData;
  session.user.finished_onboarding = fullAccountData.account.finished_onboarding;

  // Handle registration page
  if (request.nextUrl.pathname === '/register') {
    if (session.user.finished_onboarding) {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
    return NextResponse.next();
  }

  // Handle all other protected routes
  try {
    if (!session.user.finished_onboarding) {
      return NextResponse.redirect(new URL('/register', request.url));
    }
    return NextResponse.next();
  } catch (error) {
    console.error('Middleware error:', error);
    return NextResponse.redirect(new URL('/', request.url));
  }
}

/**
 * Route matcher configuration
 * Specifies which routes should be protected by the middleware
 */
export const config = {
  matcher: [
    '/',
    '/dashboard/:path*',
    '/account/:path*',
    '/settings/:path*',
    '/register',
    '/api/private/:path*',
  ],
};
