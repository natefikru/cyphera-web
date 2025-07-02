// Middleware disabled - using direct JWT authentication instead
// export { default } from 'next-auth/middleware'

import { NextRequest, NextResponse } from 'next/server';
// import { sessionStore } from '@/lib/auth/session-store';

// Routes that don't require authentication
const publicRoutes = [
  '/',
  '/api/auth/signin',
  '/api/auth/me',
  '/api/auth/callback',
  '/api/auth/customer/signin',
  '/api/auth/customer/me',
  '/api/auth/customer/logout',
  '/verify-email',
  '/customers/signin',
];

// Routes that require merchant authentication
const protectedRoutes = [
  '/dashboard',
  '/onboarding',
  '/products',
  '/subscriptions',
  '/transactions',
  '/wallets',
  '/settings',
];

// Routes that require customer authentication
const customerProtectedRoutes = [
  '/customers/dashboard',
  '/customers/subscriptions',
  '/customers/wallet',
  '/customers/settings',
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

  // Get session IDs from cookies
  const merchantSessionCookie = request.cookies.get('cyphera-session');
  const customerSessionCookie = request.cookies.get('cyphera-customer-session');

  // Check route types
  const isPublicRoute = publicRoutes.includes(pathname) || pathname.startsWith('/public/prices');
  const isProtectedRoute = protectedRoutes.some(route => pathname.startsWith(route));
  const isCustomerProtectedRoute = customerProtectedRoutes.some(route => pathname.startsWith(route));
  const isProtectedAPI = protectedAPIRoutes.some(route => pathname.startsWith(route));

  // Allow public routes without authentication
  if (isPublicRoute) {
    return NextResponse.next();
  }

  // For merchant protected routes, check merchant session
  if (isProtectedRoute && !merchantSessionCookie) {
    const redirectUrl = new URL('/', request.url);
    redirectUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(redirectUrl);
  }

  // For customer protected routes, check customer session
  if (isCustomerProtectedRoute && !customerSessionCookie) {
    // Redirect to the customer signin page
    const redirectUrl = new URL('/customers/signin', request.url);
    return NextResponse.redirect(redirectUrl);
  }

  // TEMPORARILY DISABLE SESSION INJECTION DUE TO EDGE RUNTIME LIMITATIONS
  // For protected API routes or server components, inject JWT from session store
  if ((isProtectedAPI || isProtectedRoute) && merchantSessionCookie) {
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
