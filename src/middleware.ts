import { getSession } from '@auth0/nextjs-auth0/edge';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
// import { getAPI, updateAPISession } from '@/lib/api-instance';

// Cache duration in seconds
const CACHE_DURATION = 60; // 1 minute

/**
 * Middleware to handle authentication and routing logic
 * - Protects routes based on authentication status
 * - Redirects authenticated users to dashboard
 * - Handles API authentication
 */
export async function middleware(request: NextRequest) {
  console.log('Middleware started for path:', request.nextUrl.pathname);

  // Skip middleware for Auth0 routes
  if (request.nextUrl.pathname.startsWith('/api/auth/')) {
    console.log('Skipping middleware for Auth0 route');
    return NextResponse.next();
  }

  // Get the session
  const res = new NextResponse();
  console.log('Getting session from Auth0');
  const session = await getSession(request, res);
  console.log('Session exists:', !!session);
  console.log('User in session:', !!session?.user);

  // Handle root path
  if (request.nextUrl.pathname === '/') {
    if (session?.user) {
      console.log('Authenticated user at root, redirecting to dashboard');
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
    console.log('Unauthenticated user at root, allowing access');
    return NextResponse.next();
  }

  // Require authentication for all other routes
  if (!session?.user) {
    console.log('No authenticated user, redirecting to root');
    return NextResponse.redirect(new URL('/', request.url));
  }

  // Set up API client and get account data
  try {
    console.log('Creating response with cache headers');
    const response = NextResponse.next();

    // Only fetch account data if not already in session
    // if (!session.user.account_data) {
    //   updateAPISession(session);
    //   const api = getAPI();
    //   const accountData = await api.getAccountDetails();
    //   session.user.account_data = accountData;

    // Set cache headers
    response.headers.set(
      'Cache-Control',
      `public, s-maxage=${CACHE_DURATION}, stale-while-revalidate`
    );

    console.log('Middleware completed successfully');
    return response;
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
    '/settings/:path*',
    '/products/:path*',
    '/subscriptions/:path*',
    '/customers/:path*',
    '/api/private/:path*',
  ],
};
