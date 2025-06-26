import { type NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';
import { AccountType, AccountAccessResponse } from '@/types/account';
import { getPublicAPI } from '@/lib/cyphera-api/public-api-instance';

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
  '/verify-email', // Email verification page (will be deprecated)
  '/onboarding', // Onboarding page
];

// Rate limiting for auth requests
const AUTH_REQUESTS = new Map<string, number>();
const RATE_LIMIT_WINDOW = 10 * 1000; // 10 seconds
const MAX_REQUESTS_PER_WINDOW = 20;

// Web3Auth JWKS configuration
const WEB3AUTH_JWKS_ENDPOINT = `https://api-auth.web3auth.io/jwks?project_id=${process.env.NEXT_PUBLIC_WEB3AUTH_CLIENT_ID}`;

// Cache for JWKS keys
let jwksCache: any = null;
let jwksCacheExpiry = 0;

/**
 * Fetch Web3Auth JWKS for JWT verification
 */
async function getWeb3AuthJWKS() {
  const now = Date.now();
  if (jwksCache && now < jwksCacheExpiry) {
    return jwksCache;
  }

  try {
    const response = await fetch(WEB3AUTH_JWKS_ENDPOINT);
    const jwks = await response.json();

    jwksCache = jwks;
    jwksCacheExpiry = now + 5 * 60 * 1000; // Cache for 5 minutes

    return jwks;
  } catch (error) {
    console.error('[Middleware] Failed to fetch JWKS:', error);
    return null;
  }
}

/**
 * Verify Web3Auth JWT token
 */
async function verifyWeb3AuthToken(token: string) {
  try {
    const jwks = await getWeb3AuthJWKS();
    if (!jwks || !jwks.keys || jwks.keys.length === 0) {
      throw new Error('No JWKS keys available');
    }

    // Find the appropriate key (in a production app, you'd match by kid)
    const key = jwks.keys[0];
    const publicKey = await crypto.subtle.importKey(
      'jwk',
      key,
      { name: 'RS256', hash: 'SHA-256' },
      false,
      ['verify']
    );

    const { payload } = await jwtVerify(token, publicKey, {
      issuer: 'https://api-auth.web3auth.io',
      audience: process.env.NEXT_PUBLIC_WEB3AUTH_CLIENT_ID,
    });

    return payload;
  } catch (error) {
    console.error('[Middleware] JWT verification failed:', error);
    return null;
  }
}

/**
 * Extract JWT token from request
 */
function extractTokenFromRequest(request: NextRequest): string | null {
  // Check Authorization header
  const authHeader = request.headers.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7);
  }

  // Check cookies
  const tokenCookie = request.cookies.get('web3auth_token');
  if (tokenCookie) {
    return tokenCookie.value;
  }

  return null;
}

/**
 * Web3Auth-compatible middleware
 */
export async function middleware(request: NextRequest) {
  const requestId = `mw_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  const pathname = request.nextUrl.pathname;
  const clientIp = request.ip || 'unknown';

  console.log(`[MIDDLEWARE-${requestId}] ========== Middleware Processing Started ==========`);
  console.log(`[MIDDLEWARE-${requestId}] Timestamp: ${new Date().toISOString()}`);
  console.log(`[MIDDLEWARE-${requestId}] Request Path: ${pathname}`);
  console.log(`[MIDDLEWARE-${requestId}] Request Method: ${request.method}`);
  console.log(`[MIDDLEWARE-${requestId}] Client IP: ${clientIp}`);
  console.log(
    `[MIDDLEWARE-${requestId}] User Agent: ${request.headers.get('user-agent')?.substring(0, 100)}...`
  );

  // Step 1: Check if path should bypass middleware
  const shouldBypass = systemPaths.some((path) => pathname.startsWith(path));

  if (shouldBypass) {
    console.log(`[MIDDLEWARE-${requestId}] ✅ Path bypasses middleware (system path)`);
    console.log(
      `[MIDDLEWARE-${requestId}]   - Matched system path pattern: ${systemPaths.find((path) => pathname.startsWith(path))}`
    );
    console.log(
      `[MIDDLEWARE-${requestId}] ========== Middleware Processing Completed (Bypass) ==========`
    );
    return NextResponse.next();
  }

  const response = NextResponse.next();

  console.log(`[MIDDLEWARE-${requestId}] Step 1: Checking rate limiting...`);

  // Step 2: Simple rate limiting for auth requests
  const now = Date.now();
  const requestKey = `${clientIp}:${now - (now % RATE_LIMIT_WINDOW)}`;

  const currentRequests = AUTH_REQUESTS.get(requestKey) || 0;
  console.log(
    `[MIDDLEWARE-${requestId}]   - Current requests for IP: ${currentRequests}/${MAX_REQUESTS_PER_WINDOW}`
  );

  if (currentRequests >= MAX_REQUESTS_PER_WINDOW) {
    console.log(`[MIDDLEWARE-${requestId}] ❌ Rate limit exceeded for IP: ${clientIp}`);
    console.log(
      `[MIDDLEWARE-${requestId}] ========== Middleware Processing Completed (Rate Limited) ==========`
    );
    return NextResponse.json(
      { error: 'Too many requests, please try again later' },
      { status: 429 }
    );
  }

  AUTH_REQUESTS.set(requestKey, currentRequests + 1);
  console.log(`[MIDDLEWARE-${requestId}] ✅ Rate limit check passed`);

  // Clean up old rate limit entries occasionally
  if (Math.random() < 0.01) {
    console.log(`[MIDDLEWARE-${requestId}] 🧹 Cleaning up old rate limit entries...`);
    const cutoff = Date.now() - RATE_LIMIT_WINDOW;
    let cleanedCount = 0;
    for (const [key] of AUTH_REQUESTS.entries()) {
      const keyTime = parseInt(key.split(':')[1]);
      if (keyTime < cutoff) {
        AUTH_REQUESTS.delete(key);
        cleanedCount++;
      }
    }
    console.log(`[MIDDLEWARE-${requestId}]   - Cleaned ${cleanedCount} old rate limit entries`);
  }

  try {
    console.log(`[MIDDLEWARE-${requestId}] Step 2: Extracting authentication token...`);

    // Step 3: Extract and verify JWT token
    const token = extractTokenFromRequest(request);

    console.log(`[MIDDLEWARE-${requestId}]   - Token found: ${!!token}`);

    if (token) {
      console.log(
        `[MIDDLEWARE-${requestId}]   - Token source: ${request.headers.get('authorization') ? 'Authorization header' : 'Cookie'}`
      );
      console.log(`[MIDDLEWARE-${requestId}]   - Token preview: ${token.substring(0, 30)}...`);
    }

    if (!token) {
      console.log(`[MIDDLEWARE-${requestId}] Step 3: No authentication token found`);
      console.log(`[MIDDLEWARE-${requestId}]   - Current path: ${pathname}`);
      console.log(`[MIDDLEWARE-${requestId}]   - Is root path: ${pathname === '/'}`);

      // Allow access to root only for unauthenticated users
      if (pathname === '/') {
        console.log(`[MIDDLEWARE-${requestId}] ✅ Allowing unauthenticated access to root path`);
        console.log(
          `[MIDDLEWARE-${requestId}] ========== Middleware Processing Completed (Root Access) ==========`
        );
        return response;
      }

      // Redirect all other paths to root
      console.log(`[MIDDLEWARE-${requestId}] 🔄 Redirecting unauthenticated user to root`);
      console.log(`[MIDDLEWARE-${requestId}]   - From: ${pathname}`);
      console.log(`[MIDDLEWARE-${requestId}]   - To: /`);
      console.log(
        `[MIDDLEWARE-${requestId}] ========== Middleware Processing Completed (Redirect to Root) ==========`
      );
      return NextResponse.redirect(new URL('/', request.url));
    }

    console.log(`[MIDDLEWARE-${requestId}] Step 3: Verifying JWT token...`);

    // Step 4: Verify the JWT token
    const payload = await verifyWeb3AuthToken(token);

    if (!payload) {
      console.log(`[MIDDLEWARE-${requestId}] ❌ JWT token verification failed`);
      console.log(`[MIDDLEWARE-${requestId}]   - Token was invalid or expired`);
      console.log(`[MIDDLEWARE-${requestId}]   - Current path: ${pathname}`);

      // Invalid token - redirect to root
      if (pathname === '/') {
        console.log(`[MIDDLEWARE-${requestId}] ✅ Staying on root path with invalid token`);
        console.log(
          `[MIDDLEWARE-${requestId}] ========== Middleware Processing Completed (Invalid Token, Root) ==========`
        );
        return response;
      }

      console.log(`[MIDDLEWARE-${requestId}] 🔄 Redirecting user with invalid token to root`);
      console.log(`[MIDDLEWARE-${requestId}]   - From: ${pathname}`);
      console.log(`[MIDDLEWARE-${requestId}]   - To: /`);
      console.log(
        `[MIDDLEWARE-${requestId}] ========== Middleware Processing Completed (Invalid Token, Redirect) ==========`
      );
      return NextResponse.redirect(new URL('/', request.url));
    }

    console.log(`[MIDDLEWARE-${requestId}] ✅ JWT token verified successfully`);
    console.log(
      `[MIDDLEWARE-${requestId}] Step 4: Extracting user information from JWT payload...`
    );

    // Step 5: Extract user information from JWT payload
    const userEmail = payload.email as string;
    const userId = payload.sub as string;
    const userName = payload.name as string;
    const userVerifier = payload.verifier as string;

    console.log(`[MIDDLEWARE-${requestId}]   - User ID (sub): ${userId}`);
    console.log(`[MIDDLEWARE-${requestId}]   - User Email: ${userEmail}`);
    console.log(`[MIDDLEWARE-${requestId}]   - User Name: ${userName}`);
    console.log(`[MIDDLEWARE-${requestId}]   - User Verifier: ${userVerifier}`);
    console.log(`[MIDDLEWARE-${requestId}]   - Token Issuer: ${payload.iss}`);
    console.log(`[MIDDLEWARE-${requestId}]   - Token Audience: ${payload.aud}`);

    if (!userEmail || !userId) {
      console.log(`[MIDDLEWARE-${requestId}] ❌ Invalid token payload - missing required fields`);
      console.log(`[MIDDLEWARE-${requestId}]   - Has email: ${!!userEmail}`);
      console.log(`[MIDDLEWARE-${requestId}]   - Has user ID: ${!!userId}`);

      throw new Error('Invalid token payload - missing email or user ID');
    }

    console.log(`[MIDDLEWARE-${requestId}] Step 5: Checking user onboarding status...`);

    // Step 6: Check if user has finished onboarding (this would be stored in your backend)
    // For now, we'll check if these fields exist in the JWT payload (they would be added by backend)
    const finishedOnboarding = (payload.finishedOnboarding as boolean) || false;
    const accountId = payload.accountId as string;

    console.log(
      `[MIDDLEWARE-${requestId}]   - Finished Onboarding (from JWT): ${finishedOnboarding}`
    );
    console.log(`[MIDDLEWARE-${requestId}]   - Account ID (from JWT): ${accountId || 'Not set'}`);

    // Step 7: Handle account creation for new Web3Auth users
    if (!accountId) {
      console.log(
        `[MIDDLEWARE-${requestId}] Step 6: No account ID found - creating account for new Web3Auth user...`
      );
      console.log(
        `[MIDDLEWARE-${requestId}]   - This indicates a new user who hasn't been processed by backend yet`
      );

      try {
        const accountData = await createAccountForWeb3AuthUser(userEmail, userId, requestId);

        console.log(`[MIDDLEWARE-${requestId}] ✅ Account created successfully for Web3Auth user`);
        console.log(`[MIDDLEWARE-${requestId}]   - Account ID: ${accountData.account?.id}`);
        console.log(`[MIDDLEWARE-${requestId}]   - User ID: ${accountData.user?.id}`);
        console.log(`[MIDDLEWARE-${requestId}]   - Account Name: ${accountData.account?.name}`);
        console.log(
          `[MIDDLEWARE-${requestId}]   - Finished Onboarding: ${accountData.account?.finished_onboarding}`
        );

        // Update our local variables with the new account data
        // Note: In a real implementation, you'd update the JWT token or session
        const newAccountFinishedOnboarding = accountData.account?.finished_onboarding || false;

        console.log(
          `[MIDDLEWARE-${requestId}]   - Updated onboarding status: ${newAccountFinishedOnboarding}`
        );

        // Since this is a new user, they likely need onboarding
        if (!newAccountFinishedOnboarding) {
          console.log(
            `[MIDDLEWARE-${requestId}] 🔄 New user needs onboarding - redirecting to /onboarding`
          );

          if (pathname !== '/onboarding') {
            console.log(`[MIDDLEWARE-${requestId}]   - From: ${pathname}`);
            console.log(`[MIDDLEWARE-${requestId}]   - To: /onboarding`);
            console.log(
              `[MIDDLEWARE-${requestId}] ========== Middleware Processing Completed (New User to Onboarding) ==========`
            );
            return NextResponse.redirect(new URL('/onboarding', request.url));
          }

          console.log(`[MIDDLEWARE-${requestId}] ✅ User is already on onboarding page`);
          console.log(
            `[MIDDLEWARE-${requestId}] ========== Middleware Processing Completed (On Onboarding) ==========`
          );
          return response;
        }
      } catch (error) {
        console.log(`[MIDDLEWARE-${requestId}] ⚠️ Account creation error (non-critical):`, error);
        console.log(`[MIDDLEWARE-${requestId}]   - Will continue with middleware processing`);
        console.log(
          `[MIDDLEWARE-${requestId}]   - Error type: ${error instanceof Error ? error.constructor.name : typeof error}`
        );
        console.log(
          `[MIDDLEWARE-${requestId}]   - Error message: ${error instanceof Error ? error.message : String(error)}`
        );
      }
    } else {
      console.log(`[MIDDLEWARE-${requestId}] ✅ User has existing account ID: ${accountId}`);
    }

    console.log(
      `[MIDDLEWARE-${requestId}] Step 7: Determining user flow based on onboarding status...`
    );

    // Step 8: Handle onboarding requirement
    if (!finishedOnboarding) {
      console.log(`[MIDDLEWARE-${requestId}] 🎯 User has NOT finished onboarding`);
      console.log(`[MIDDLEWARE-${requestId}]   - Current path: ${pathname}`);
      console.log(
        `[MIDDLEWARE-${requestId}]   - Is on onboarding page: ${pathname === '/onboarding'}`
      );

      if (pathname !== '/onboarding') {
        console.log(`[MIDDLEWARE-${requestId}] 🔄 Redirecting user to complete onboarding`);
        console.log(`[MIDDLEWARE-${requestId}]   - From: ${pathname}`);
        console.log(`[MIDDLEWARE-${requestId}]   - To: /onboarding`);
        console.log(
          `[MIDDLEWARE-${requestId}]   - Reason: User has not finished onboarding process`
        );
        console.log(
          `[MIDDLEWARE-${requestId}] ========== Middleware Processing Completed (Redirect to Onboarding) ==========`
        );
        return NextResponse.redirect(new URL('/onboarding', request.url));
      }

      console.log(`[MIDDLEWARE-${requestId}] ✅ User is on onboarding page - allowing access`);
      console.log(
        `[MIDDLEWARE-${requestId}] ========== Middleware Processing Completed (Onboarding Page Access) ==========`
      );
      return response;
    }

    console.log(`[MIDDLEWARE-${requestId}] Step 8: Handling fully authenticated user...`);
    console.log(`[MIDDLEWARE-${requestId}] ✅ User has finished onboarding - full access granted`);

    // Step 9: Handle fully authenticated users
    if (finishedOnboarding) {
      console.log(`[MIDDLEWARE-${requestId}]   - Current path: ${pathname}`);
      console.log(`[MIDDLEWARE-${requestId}]   - Is root path: ${pathname === '/'}`);
      console.log(
        `[MIDDLEWARE-${requestId}]   - Is auth flow path: ${authFlowPaths.includes(pathname)}`
      );

      // Redirect root to dashboard
      if (pathname === '/') {
        console.log(
          `[MIDDLEWARE-${requestId}] 🔄 Redirecting authenticated user from root to dashboard`
        );
        console.log(`[MIDDLEWARE-${requestId}]   - From: ${pathname}`);
        console.log(`[MIDDLEWARE-${requestId}]   - To: /dashboard`);
        console.log(
          `[MIDDLEWARE-${requestId}]   - Reason: Authenticated users should go to dashboard`
        );
        console.log(
          `[MIDDLEWARE-${requestId}] ========== Middleware Processing Completed (Root to Dashboard) ==========`
        );
        return NextResponse.redirect(new URL('/dashboard', request.url));
      }

      // Allow access to all paths except auth flow paths
      if (!authFlowPaths.includes(pathname)) {
        console.log(`[MIDDLEWARE-${requestId}] ✅ Allowing access to protected path: ${pathname}`);
        console.log(
          `[MIDDLEWARE-${requestId}] ========== Middleware Processing Completed (Protected Access) ==========`
        );
        return response;
      }

      // Redirect auth flow paths to dashboard
      console.log(`[MIDDLEWARE-${requestId}] 🔄 Redirecting from auth flow path to dashboard`);
      console.log(`[MIDDLEWARE-${requestId}]   - From: ${pathname}`);
      console.log(`[MIDDLEWARE-${requestId}]   - To: /dashboard`);
      console.log(
        `[MIDDLEWARE-${requestId}]   - Reason: Authenticated users don't need auth flow pages`
      );
      console.log(
        `[MIDDLEWARE-${requestId}] ========== Middleware Processing Completed (Auth Flow to Dashboard) ==========`
      );
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
  } catch (error) {
    console.log(`[MIDDLEWARE-${requestId}] ❌❌❌ MIDDLEWARE ERROR ❌❌❌`);
    console.log(
      `[MIDDLEWARE-${requestId}] Error type: ${error instanceof Error ? error.constructor.name : typeof error}`
    );
    console.log(
      `[MIDDLEWARE-${requestId}] Error message: ${error instanceof Error ? error.message : String(error)}`
    );

    if (error instanceof Error && error.stack) {
      console.log(`[MIDDLEWARE-${requestId}] Error stack trace:`);
      console.log(error.stack);
    }

    console.log(
      `[MIDDLEWARE-${requestId}] 🔄 Continuing to page due to error - client-side can handle auth issues`
    );
    console.log(
      `[MIDDLEWARE-${requestId}] ========== Middleware Processing Completed (Error Fallback) ==========`
    );

    // For errors, continue to the page - client-side code can handle auth issues
    return response;
  }

  console.log(`[MIDDLEWARE-${requestId}] ⚠️ Reached end of middleware without explicit handling`);
  console.log(`[MIDDLEWARE-${requestId}] 🔄 Default: redirecting to root`);
  console.log(`[MIDDLEWARE-${requestId}]   - From: ${pathname}`);
  console.log(`[MIDDLEWARE-${requestId}]   - To: /`);
  console.log(
    `[MIDDLEWARE-${requestId}] ========== Middleware Processing Completed (Default Redirect) ==========`
  );

  // Default: redirect to root for any unhandled paths
  return NextResponse.redirect(new URL('/', request.url));
}

/**
 * Create account for new Web3Auth users
 */
async function createAccountForWeb3AuthUser(
  email: string,
  userId: string,
  requestId: string
): Promise<AccountAccessResponse> {
  console.log(`[MIDDLEWARE-${requestId}] [ACCOUNT-CREATION] Starting account creation...`);
  console.log(`[MIDDLEWARE-${requestId}] [ACCOUNT-CREATION]   - Email: ${email}`);
  console.log(`[MIDDLEWARE-${requestId}] [ACCOUNT-CREATION]   - User ID: ${userId}`);

  try {
    const accountData = {
      name: email,
      account_type: AccountType.MERCHANT,
      metadata: {
        ownerWeb3AuthId: userId,
        email: email,
        authProvider: 'web3auth',
      },
    };

    console.log(
      `[MIDDLEWARE-${requestId}] [ACCOUNT-CREATION] Calling backend API with account data:`
    );
    console.log(`[MIDDLEWARE-${requestId}] [ACCOUNT-CREATION]   - Name: ${accountData.name}`);
    console.log(
      `[MIDDLEWARE-${requestId}] [ACCOUNT-CREATION]   - Account Type: ${accountData.account_type}`
    );
    console.log(
      `[MIDDLEWARE-${requestId}] [ACCOUNT-CREATION]   - Metadata keys: ${Object.keys(accountData.metadata)}`
    );

    const account = await getPublicAPI().signInOrRegister(accountData);

    console.log(`[MIDDLEWARE-${requestId}] [ACCOUNT-CREATION] ✅ Account created successfully`);
    console.log(
      `[MIDDLEWARE-${requestId}] [ACCOUNT-CREATION]   - Account ID: ${account.account?.id}`
    );
    console.log(`[MIDDLEWARE-${requestId}] [ACCOUNT-CREATION]   - User ID: ${account.user?.id}`);
    console.log(
      `[MIDDLEWARE-${requestId}] [ACCOUNT-CREATION]   - Account Name: ${account.account?.name}`
    );
    console.log(
      `[MIDDLEWARE-${requestId}] [ACCOUNT-CREATION]   - Finished Onboarding: ${account.account?.finished_onboarding}`
    );

    return account;
  } catch (error) {
    console.log(`[MIDDLEWARE-${requestId}] [ACCOUNT-CREATION] ❌ Account creation failed`);
    console.log(
      `[MIDDLEWARE-${requestId}] [ACCOUNT-CREATION]   - Error type: ${error instanceof Error ? error.constructor.name : typeof error}`
    );
    console.log(
      `[MIDDLEWARE-${requestId}] [ACCOUNT-CREATION]   - Error message: ${error instanceof Error ? error.message : String(error)}`
    );

    if (error instanceof Error && error.stack) {
      console.log(`[MIDDLEWARE-${requestId}] [ACCOUNT-CREATION]   - Error stack: ${error.stack}`);
    }

    throw error;
  }
}

export const config = {
  matcher:
    '/((?!_next/static|_next/image|favicon.ico|public/|__nextjs_original-stack-frame|static/|images/|assets/).*)',
};
