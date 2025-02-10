import { getSession } from '@auth0/nextjs-auth0/edge';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
// import { getAPI, updateAPISession } from '@/lib/api-instance';

/**
 * Middleware to handle authentication and routing logic
 * - Protects routes based on authentication status
 * - Redirects authenticated users to dashboard
 * - Handles API authentication
 */
export async function middleware(request: NextRequest) {
  // Skip middleware for Auth0 routes and static files
  if (request.nextUrl.pathname.startsWith('/api/auth/')) {
    return NextResponse.next();
  }

  try {
    // Create base response
    const res = NextResponse.next();

    // Get the session with both request and response
    const session = await getSession(request, res);

    // Handle root path
    if (request.nextUrl.pathname === '/') {
      if (session?.user) {
        // Create redirect response
        const response = NextResponse.redirect(new URL('/dashboard', request.url));

        // Copy all headers from the original response
        res.headers.forEach((value, key) => {
          response.headers.set(key, value);
        });

        return response;
      }
      return res;
    }

    // Require authentication for all other routes
    if (!session?.user) {
      // Create redirect response
      const response = NextResponse.redirect(new URL('/', request.url));

      // Copy all headers from the original response
      res.headers.forEach((value, key) => {
        response.headers.set(key, value);
      });

      return response;
    }

    // Set cache headers for authenticated routes
    res.headers.set('Cache-Control', 'no-store, must-revalidate');
    res.headers.set('Pragma', 'no-cache');
    res.headers.set('Expires', '0');

    return res;
  } catch (error) {
    console.error('Middleware error:', error);
    // On error, redirect to home and clear session
    const response = NextResponse.redirect(new URL('/', request.url));
    return response;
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
