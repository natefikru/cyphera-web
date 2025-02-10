import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { getAPI } from '@/lib/api-instance';
import { AccountType } from '@/types/api';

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

  // If account data is missing and not on root, try to fetch it
  if (!metadata.account_data && request.nextUrl.pathname !== '/') {
    try {
      const api = await getAPI().catch(() => null);
      if (!api) {
        return NextResponse.redirect(new URL('/', request.url));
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
        return NextResponse.redirect(new URL('/', request.url));
      }

      // Return the original response instead of redirecting
      return response;
    } catch (error) {
      console.error('Failed to fetch account data:', error);
      // If we can't get account data, redirect to home page
      return NextResponse.redirect(new URL('/', request.url));
    }
  }

  return response;
}

/**
 * Route matcher configuration
 */
export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|public/).*)'],
};
