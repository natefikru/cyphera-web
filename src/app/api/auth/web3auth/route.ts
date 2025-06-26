import { NextRequest, NextResponse } from 'next/server';
import { verifyWeb3AuthJWT, createOrUpdateWeb3AuthUser } from '@/lib/web3auth/backend-integration';

/**
 * POST /api/auth/web3auth
 * Handles Web3Auth authentication by:
 * 1. Verifying the JWT token (if provided)
 * 2. Creating/updating user account
 * 3. Creating Smart Account wallet
 */
export async function POST(request: NextRequest) {
  const requestId = `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  console.log(
    `[AUTH-API-${requestId}] ========== Web3Auth Authentication Request Started ==========`
  );

  try {
    const body = await request.json();
    const { token } = body;

    console.log(`[AUTH-API-${requestId}] Step 1: Analyzing request payload...`);
    console.log(`[AUTH-API-${requestId}]   - Has JWT token: ${!!token}`);

    if (!token) {
      console.log(`[AUTH-API-${requestId}] ❌ ERROR: JWT token is missing from the request.`);
      return NextResponse.json({ error: 'JWT token is required' }, { status: 400 });
    }

    console.log(`[AUTH-API-${requestId}] Step 2: Verifying Web3Auth JWT...`);
    const payload = await verifyWeb3AuthJWT(token);

    if (payload) {
      console.log(`[AUTH-API-${requestId}] ✅ JWT verified successfully.`);
      console.log(`[AUTH-API-${requestId}] Step 3: Creating or updating user account...`);

      const result = await createOrUpdateWeb3AuthUser(payload);

      console.log(`[AUTH-API-${requestId}] ✅ Account processed successfully.`);
      console.log(`[AUTH-API-${requestId}]   - Account ID: ${result.account?.id}`);
      console.log(`[AUTH-API-${requestId}]   - User ID: ${result.user?.id}`);

      // We need to return the onboarding status to the client
      const responsePayload = {
        ...result,
        finishedOnboarding: result.account?.finished_onboarding || false,
      };

      console.log(`[AUTH-API-${requestId}] Step 4: Preparing to send response to client.`);
      return NextResponse.json(responsePayload);
    } else {
      console.log(`[AUTH-API-${requestId}] ❌ ERROR: JWT verification failed.`);
      return NextResponse.json({ error: 'Invalid JWT token' }, { status: 401 });
    }
  } catch (error: any) {
    console.error(`[AUTH-API-${requestId}] ❌ FATAL ERROR: An unexpected error occurred.`);
    console.error(`[AUTH-API-${requestId}]   - Error Message: ${error.message}`);
    console.error(`[AUTH-API-${requestId}]   - Error Stack: ${error.stack}`);
    return NextResponse.json(
      {
        error: 'Authentication failed',
        details: error.message,
        requestId: requestId,
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/auth/web3auth/verify
 * Verifies Web3Auth JWT token without creating/updating user
 */
export async function GET(request: NextRequest) {
  const requestId = `verify_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  console.log(
    `[AUTH-VERIFY-${requestId}] ========== Web3Auth Token Verification Started ==========`
  );

  try {
    const token = request.headers.get('authorization')?.replace('Bearer ', '');

    console.log(`[AUTH-VERIFY-${requestId}] Token provided: ${!!token}`);

    if (!token) {
      console.log(`[AUTH-VERIFY-${requestId}] ❌ No authorization token provided`);
      return NextResponse.json({ error: 'Authorization token is required' }, { status: 400 });
    }

    console.log(`[AUTH-VERIFY-${requestId}] Verifying JWT token: ${token.substring(0, 50)}...`);

    // Verify the Web3Auth JWT token
    const payload = await verifyWeb3AuthJWT(token);

    if (!payload) {
      console.log(`[AUTH-VERIFY-${requestId}] ❌ JWT token verification failed`);
      return NextResponse.json({ error: 'Invalid JWT token' }, { status: 401 });
    }

    console.log(`[AUTH-VERIFY-${requestId}] ✅ JWT token verified successfully`);
    console.log(`[AUTH-VERIFY-${requestId}]   - Sub: ${payload.sub}`);
    console.log(`[AUTH-VERIFY-${requestId}]   - Email: ${payload.email}`);
    console.log(`[AUTH-VERIFY-${requestId}]   - Verifier: ${payload.verifier}`);

    const responseData = {
      success: true,
      valid: true,
      payload: {
        sub: payload.sub,
        email: payload.email,
        name: payload.name,
        verifier: payload.verifier,
        verifierId: payload.verifierId,
        typeOfLogin: payload.typeOfLogin,
      },
    };

    console.log(
      `[AUTH-VERIFY-${requestId}] ========== Token Verification Completed Successfully ==========`
    );

    return NextResponse.json(responseData);
  } catch (error) {
    console.log(`[AUTH-VERIFY-${requestId}] ❌ Token verification error:`, error);

    return NextResponse.json(
      {
        error: 'Token verification failed',
        valid: false,
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
