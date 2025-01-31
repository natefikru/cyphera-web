import { getAccessToken, getSession } from '@auth0/nextjs-auth0/edge';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { CypheraAPI } from '@/services/api';

interface UserResponse {
  id: string;
  auth0_id: string;
  email: string;
  // Add other user fields as needed
}

interface AccountResponse {
  id: string;
  finished_onboarding: boolean;
  // Add other account fields as needed
}

/**
 * Middleware to protect API routes and ensure user authentication
 */
export async function middleware(request: NextRequest) {
  // Skip middleware for Auth0 routes
  if (request.nextUrl.pathname.startsWith('/api/auth/')) {
    return NextResponse.next();
  }

  // Get the session
  const res = new NextResponse();
  const session = await getSession(request, res);

  // Handle root path ('/')
  if (request.nextUrl.pathname === '/') {
    // For root path, only redirect if user is already authenticated
    if (session?.user) {
      // If authenticated but not onboarded, go to register
      if (!session.user.app_metadata?.finished_onboarding) {
        return NextResponse.redirect(new URL('/register', request.url));
      }
      // If authenticated and onboarded, go to dashboard
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
    // Allow unauthenticated users to view the root page
    return NextResponse.next();
  }

  // For all non-root paths, require authentication
  if (!session?.user) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  // Handle register page
  if (request.nextUrl.pathname === '/register') {
    // If user has finished onboarding, redirect to dashboard
    if (session.user.app_metadata?.finished_onboarding) {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
    // Otherwise allow access to register page
    return NextResponse.next();
  }

  // For all other protected routes
  try {
    const { cypheraAccountId, cypheraUserId, accountCreated } = session.user.app_metadata || {};

    // If user hasn't finished onboarding, redirect to register
    if (!session.user.app_metadata?.finished_onboarding) {
      return NextResponse.redirect(new URL('/register', request.url));
    }

    // Setup API client
    const api = new CypheraAPI();
    const accessToken = await getAccessToken(request, res);
    api.setAccessToken(accessToken.accessToken || '');
    if (cypheraAccountId) {
      api.setAccountId(cypheraAccountId);
    }

    // Verify user data exists
    if (!cypheraUserId || !accountCreated) {
      const user = await api.get<UserResponse>(`/users/auth0/${session.user.sub}`);
      if (!user) {
        return NextResponse.redirect(new URL('/', request.url));
      }
    }

    // Verify account exists and check onboarding status
    const account = await api.get<AccountResponse>(`/accounts/${cypheraAccountId}`);
    if (!account.finished_onboarding) {
      return NextResponse.redirect(new URL('/register', request.url));
    }

    return NextResponse.next();
  } catch (error) {
    console.error('Middleware error:', error);
    return NextResponse.redirect(new URL('/', request.url));
  }
}

// These routes are protected by the middleware
export const config = {
  matcher: [
    '/', // Include root to handle authenticated user redirects
    '/dashboard/:path*',
    '/account/:path*',
    '/settings/:path*',
    '/register',
    '/api/private/:path*',
  ],
};
