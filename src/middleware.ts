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
  // Debug environment variables
  const envDebug = {
    hasSecret: !!process.env.AUTH0_SECRET,
    secretLength: process.env.AUTH0_SECRET?.length,
    baseUrl: process.env.AUTH0_BASE_URL,
    issuerUrl: process.env.AUTH0_ISSUER_BASE_URL,
    path: request.nextUrl.pathname,
  };

  // Use Response.json() for Edge Runtime logging
  await fetch('https://edge-logs.vercel.app', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(envDebug),
  }).catch(() => {}); // Ignore fetch errors

  // Skip middleware for Auth0 routes
  if (request.nextUrl.pathname.startsWith('/api/auth/')) {
    return NextResponse.next();
  }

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

  // Set up API client and get account data
  try {
    const response = NextResponse.next();

    // Set cache headers
    response.headers.set(
      'Cache-Control',
      `public, s-maxage=${CACHE_DURATION}, stale-while-revalidate`
    );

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
