import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { AccountType, FullAccountResponse } from '@/types/api';
import { CypheraAPIClient } from '@/services/cyphera-api';
import { getPublicAPI } from './lib/public-api-instance';
import { createClient } from './lib/supabase-server';

// Paths that can bypass middleware checks
const systemPaths = [
  '/_next',
  '/api',
  '/auth/callback',
  '/auth/logout',
  '/public',
  '/favicon.ico',
  '/__nextjs_original-stack-frame',
  '/static',
  '/images',
  '/assets',
];

// Authentication flow paths
const authFlowPaths = [
  '/', // Landing/login page
  '/verify-email', // Email verification page
  '/onboarding', // Onboarding page
];

// Rate limiting for auth requests
const AUTH_REQUESTS = new Map<string, number>();
const RATE_LIMIT_WINDOW = 10 * 1000; // 10 seconds
const MAX_REQUESTS_PER_WINDOW = 20;

/**
 * Middleware to handle authentication and routing flow based on:
 * 1. Email verification (ev)
 * 2. Finished onboarding (fo)
 *
 * All paths are protected by default unless explicitly listed in systemPaths or authFlowPaths
 */
export async function middleware(request: NextRequest) {
  // Skip middleware for system paths - do this check first and with minimal logging
  if (systemPaths.some((path) => request.nextUrl.pathname.startsWith(path))) {
    return NextResponse.next();
  }

  const response = NextResponse.next();

  // Simple rate limiting for auth requests
  const clientIp = request.ip || 'unknown';
  const now = Date.now();
  const requestKey = `${clientIp}:${now - (now % RATE_LIMIT_WINDOW)}`;

  const currentRequests = AUTH_REQUESTS.get(requestKey) || 0;
  if (currentRequests >= MAX_REQUESTS_PER_WINDOW) {
    return NextResponse.json(
      { error: 'Too many requests, please try again later' },
      { status: 429 }
    );
  }

  AUTH_REQUESTS.set(requestKey, currentRequests + 1);

  // Clean up old rate limit entries every 10 minutes
  if (Math.random() < 0.01) {
    // Only run cleanup occasionally (1% chance per request)
    const cutoff = Date.now() - RATE_LIMIT_WINDOW;
    for (const [key] of AUTH_REQUESTS.entries()) {
      const keyTime = parseInt(key.split(':')[1]);
      if (keyTime < cutoff) {
        AUTH_REQUESTS.delete(key);
      }
    }
  }

  // Create supabase client
  const supabase = createClient(request, response);

  try {
    // Get session and user
    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    // Handle unauthenticated users
    if (!session || !user || sessionError || userError) {
      // Allow access to root only
      if (request.nextUrl.pathname === '/') {
        return response;
      }
      // Redirect all other paths to root
      return NextResponse.redirect(new URL('/', request.url));
    }

    // Get authentication status
    const emailVerified = user.user_metadata?.email_verified || false;
    const finishedOnboarding = user.user_metadata?.finished_onboarding || false;
    const hasAccountId = user.user_metadata?.account_id;

    // Handle email verification required
    if (!emailVerified) {
      if (request.nextUrl.pathname !== '/verify-email') {
        return NextResponse.redirect(new URL('/verify-email', request.url));
      }
      return response;
    }

    // Handle account creation after email verification
    if (emailVerified && !hasAccountId) {
      try {
        const accountData = await signInOrRegister(supabase);
        await supabase.auth.updateUser({
          data: {
            user_id: accountData.user.id,
            account_id: accountData.account.id,
            workspace_id: accountData.workspaces[0]?.id,
          },
        });
      } catch (error) {
        console.error('[Middleware] Account creation error:', error);
      }
    }

    // Handle onboarding required
    if (emailVerified && !finishedOnboarding) {
      if (request.nextUrl.pathname !== '/onboarding') {
        return NextResponse.redirect(new URL('/onboarding', request.url));
      }
      return response;
    }

    // Handle fully authenticated users (ev=true and fo=true)
    if (emailVerified && finishedOnboarding) {
      // Redirect root to dashboard
      if (request.nextUrl.pathname === '/') {
        return NextResponse.redirect(new URL('/dashboard', request.url));
      }

      // Allow access to all paths except auth flow paths
      if (!authFlowPaths.includes(request.nextUrl.pathname)) {
        return response;
      }

      // Redirect auth flow paths to dashboard
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
  } catch (error) {
    // Handle errors gracefully without crashing the middleware
    console.error('[Middleware] Error:', error);
    // For errors, just continue to the page - the client-side code can handle auth issues
    return response;
  }

  // Default: redirect to root for any unhandled paths
  return NextResponse.redirect(new URL('/', request.url));
}

/**
 * Create account for new verified users
 */
async function signInOrRegister(supabase: any): Promise<FullAccountResponse> {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) throw new Error('No authenticated user found');

  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();
  if (sessionError || !session?.access_token) throw new Error('No access token available');

  const account = await getPublicAPI().signInOrRegister({
    name: user.email || '',
    account_type: AccountType.MERCHANT,
    metadata: {
      ownerSupabaseId: user.id,
      email: user.email,
    },
  });

  const api = new CypheraAPIClient();
  api.setRequestData({
    ...user,
    access_token: session.access_token,
    account_id: account.account.id,
    workspace_id: account.workspaces[0]?.id,
    user_id: account.user.id,
    id: user.id,
    app_metadata: user.app_metadata,
    user_metadata: user.user_metadata,
    aud: user.aud,
    created_at: user.created_at,
  });

  return account;
}

export const config = {
  matcher:
    '/((?!_next/static|_next/image|favicon.ico|public/|__nextjs_original-stack-frame|static/|images/|assets/).*)',
};
