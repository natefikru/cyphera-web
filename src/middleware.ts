// Middleware disabled - using direct JWT authentication instead
// export { default } from 'next-auth/middleware'

import { NextRequest, NextResponse } from 'next/server';
// import { sessionStore } from '@/lib/auth/session-store';

// Routes that don't require authentication
const publicRoutes = [
  '/',
  '/api/auth/signin',
  '/api/auth/callback',
  '/verify-email',
];

// Routes that require authentication
const protectedRoutes = [
  '/dashboard',
  '/onboarding', 
  '/customers',
  '/products',
  '/subscriptions',
  '/transactions',
  '/wallets',
  '/settings',
];

// API routes that need JWT injection
const protectedAPIRoutes = [
  '/api/customers',
  '/api/products', 
  '/api/subscriptions',
  '/api/transactions',
  '/api/wallets',
  '/api/accounts/onboard',
];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  
  // Skip middleware for static files and Next.js internals
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/favicon') ||
    pathname.startsWith('/icon') ||
    pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  // Get session ID from cookie (lightweight)
  const sessionCookie = request.cookies.get('cyphera-session');

  // Check if this is a protected route
  const isProtectedRoute = protectedRoutes.some(route => pathname.startsWith(route));
  const isProtectedAPI = protectedAPIRoutes.some(route => pathname.startsWith(route));
  const isPublicRoute = publicRoutes.includes(pathname);

  // For protected routes, check if we have a valid session
  if (isProtectedRoute && !sessionCookie) {
    const redirectUrl = new URL('/', request.url);
    redirectUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(redirectUrl);
  }

  // TEMPORARILY DISABLE SESSION INJECTION DUE TO EDGE RUNTIME LIMITATIONS
  // For protected API routes or server components, inject JWT from session store
  if ((isProtectedAPI || isProtectedRoute) && sessionCookie) {
    // For now, just pass through without session injection
    // Authentication will be handled by individual API routes
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};
