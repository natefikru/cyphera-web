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
  // Allow access to home page without authentication
  if (request.nextUrl.pathname === '/') {
    return NextResponse.next();
  }

  const res = new NextResponse();
  const session = await getSession(request, res);
  if (!session?.user) return NextResponse.redirect(new URL('/api/auth/login', request.url));

  // Get the Cyphera IDs from the session metadata
  const { cypheraAccountId, cypheraUserId, cypheraWorkspaceId, accountCreated } =
    session.user.app_metadata || {};

  const api = new CypheraAPI();
  const accessToken = await getAccessToken(request, res);
  api.setAccessToken(accessToken.accessToken || '');
  if (cypheraAccountId) {
    api.setAccountId(cypheraAccountId);
  }

  try {
    // If we don't have the metadata, fetch user data
    if (!cypheraUserId || !accountCreated) {
      const user = await api.get<UserResponse>(`/users/auth0/${session.user.sub}`);
      if (!user) {
        return NextResponse.redirect(new URL('/', request.url));
      }
    }

    console.log(
      'cypheraUserId',
      cypheraUserId,
      'cypheraAccountId',
      cypheraAccountId,
      'cypheraWorkspaceId',
      cypheraWorkspaceId,
      'accountCreated',
      accountCreated,
      'session.user.sub',
      session.user.sub
    );

    // TODO: Validate the user has access to the workspace
    // If we don't have the account ID in metadata or need to check onboarding status
    // if (!cypheraAccountId || !accountCreated) {
    //   const account = await api.get<AccountResponse>(`/accounts/${session.user.sub}`);

    //   // If user hasn't finished onboarding, redirect to signup
    //   if (!account.finished_onboarding && !request.nextUrl.pathname.startsWith('/signup')) {
    //     return NextResponse.redirect(new URL('/signup', request.url))
    //   }

    //   // If user has finished onboarding, prevent access to signup
    //   if (account.finished_onboarding && request.nextUrl.pathname.startsWith('/signup')) {
    //     return NextResponse.redirect(new URL('/', request.url))
    //   }
    // }

    // get account data, and check to see if the user has finished onboarding, if not, redirect to signup,
    // if the user is already on the sign up page, don't do anything
    const account = await api.get<AccountResponse>(`/accounts/${cypheraAccountId}`);
    if (!account.finished_onboarding) {
      if (request.nextUrl.pathname.startsWith('/signup')) {
        return NextResponse.next();
      } else {
        return NextResponse.redirect(new URL('/signup', request.url));
      }
    }

    return NextResponse.next();
  } catch (error) {
    console.error('Middleware error:', error);
    return NextResponse.redirect(new URL('/api/auth/login', request.url));
  }
}

// These routes are protected by the middleware
export const config = {
  matcher: [
    '/api/private/:path*',
    '/dashboard/:path*',
    '/account/:path*',
    '/settings/:path*',
    '/signup/:path*',
  ],
};
