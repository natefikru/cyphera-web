import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { AccountType } from '@/types/api';
import { CypheraAPIClient } from '@/services/cyphera-api';

// Next.js system paths that should be public
const systemPaths = [
  '/_next',
  '/api/auth',
  '/auth/callback',
  '/auth/logout',
  '/api/auth/logout',
  '/public',
  '/favicon.ico',
];

// Paths that don't require account data
const noAccountDataPaths = ['/signup', '/onboarding'];

/**
 * Middleware to handle basic authentication flow
 */
export async function middleware(request: NextRequest) {
  // Skip middleware for Next.js system paths
  if (systemPaths.some((path) => request.nextUrl.pathname.startsWith(path))) {
    return NextResponse.next();
  }

  const response = NextResponse.next();

  // Create supabase client
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value;
        },
        set(name: string, value: string, options: CookieOptions) {
          response.cookies.set({ name, value, ...options });
        },
        remove(name: string, options: CookieOptions) {
          response.cookies.delete({ name, ...options });
        },
      },
    }
  );

  // Get authenticated user
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  // For all paths except root, require authentication
  if (request.nextUrl.pathname !== '/' && (!user || userError)) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  // If on root and authenticated, redirect to dashboard
  if (request.nextUrl.pathname === '/' && user) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  // Check for required user data
  const metadata = user?.user_metadata || {};

  // Skip account data check for certain paths
  if (noAccountDataPaths.includes(request.nextUrl.pathname)) {
    return response;
  }

  // If account data is missing and not on root, try to fetch it
  if (!metadata.account_data && request.nextUrl.pathname !== '/') {
    try {
      // Use setup API for initial account creation
      const api = await initializeSetupAPI(supabase).catch(() => null);

      if (!api) {
        return response;
      }

      const accountData = await api.accounts.signIn({
        name: user?.email || '',
        account_type: AccountType.MERCHANT,
        metadata: {
          ownerSupabaseId: user?.id,
          email: user?.email,
        },
      });

      // Update user metadata with account data
      const { error: updateError } = await supabase.auth.updateUser({
        data: {
          account_data: accountData,
          user_id: accountData.user.id,
          account_id: accountData.account.id,
          workspace_id: accountData.workspaces[0]?.id,
        },
      });

      if (updateError) {
        return response;
      }

      return response;
    } catch {
      return response;
    }
  }

  return response;
}

/**
 * Initialize API client for initial account setup
 * This bypasses the normal checks since we don't have account data yet
 */
async function initializeSetupAPI(supabase: any) {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.access_token) {
    throw new Error('No access token available');
  }

  const api = new CypheraAPIClient();
  api.setRequestData({
    access_token: session.access_token,
    id: session.user.id,
    aud: session.user.aud,
    created_at: session.user.created_at,
    app_metadata: session.user.app_metadata,
    user_metadata: session.user.user_metadata,
  });

  return api;
}

/**
 * Route matcher configuration
 */
export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|public/).*)'],
};
