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
  // Skip middleware for static files and auth routes
  if (
    request.nextUrl.pathname.startsWith('/_next/') ||
    request.nextUrl.pathname.startsWith('/api/auth/') ||
    request.nextUrl.pathname.includes('.') // Skip files with extensions
  ) {
    return NextResponse.next();
  }

  try {
    // Get the session
    const res = new NextResponse();
    const session = await getSession(request, res);

    // Handle root path
    if (request.nextUrl.pathname === '/') {
      if (session?.user) {
        return NextResponse.redirect(new URL('/dashboard', request.url));
      }
      return NextResponse.next();
    }

    // Require authentication for all other routes
    if (!session?.user) {
      return NextResponse.redirect(new URL('/', request.url));
    }

    const response = NextResponse.next();
    response.headers.set(
      'Cache-Control',
      `public, s-maxage=${CACHE_DURATION}, stale-while-revalidate`
    );
    return response;
  } catch (error) {
    // Create a more detailed error response
    const errorInfo = {
      error: 'Auth Configuration Error',
      message: error instanceof Error ? error.message : 'Unknown error',
      path: request.nextUrl.pathname,
      hasSecret: !!process.env.AUTH0_SECRET,
      secretLength: process.env.AUTH0_SECRET?.length || 0,
      hasBaseUrl: !!process.env.AUTH0_BASE_URL,
      hasIssuerUrl: !!process.env.AUTH0_ISSUER_BASE_URL,
      hasClientId: !!process.env.AUTH0_CLIENT_ID,
      hasClientSecret: !!process.env.AUTH0_CLIENT_SECRET,
    };

    return NextResponse.json(errorInfo, { status: 500 });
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
