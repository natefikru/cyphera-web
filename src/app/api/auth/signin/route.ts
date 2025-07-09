import { NextRequest, NextResponse } from 'next/server';
import { PublicAPI } from '@/services/cyphera-api/public';
import type { AccountRequest, AccountAccessResponse } from '@/types/account';
import { sessionStore } from '@/lib/auth/session-store';

/**
 * POST /api/auth/signin
 * Server-side Web3Auth signin endpoint that can access the CYPHERA_API_KEY
 */
export async function POST(request: NextRequest) {
  try {
    // Parse the request body
    const accountData: AccountRequest = await request.json();
    
    // Validate required fields
    if (!accountData.metadata?.ownerWeb3AuthId) {
      return NextResponse.json(
        { error: 'Missing ownerWeb3AuthId in metadata' },
        { status: 400 }
      );
    }
    
    if (!accountData.metadata?.verifier) {
      return NextResponse.json(
        { error: 'Missing verifier in metadata' },
        { status: 400 }
      );
    }

    // Extract the JWT token from Web3Auth data
    const rawUserInfo = accountData.metadata?.raw_userInfo as Record<string, unknown>;
    let accessToken = rawUserInfo?.idToken as string;
    
    // Handle the case where frontend sends placeholder token
    if (!accessToken || accessToken === 'web3auth_no_token') {
      // Generate a temporary session token for Web3Auth users without JWT
      accessToken = `web3auth_session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      console.log('⚠️ No valid JWT token from Web3Auth, using temporary session token');
    }

    // Log wallet data if present
    if (accountData.wallet_data) {
      console.log('🔐 Web3Auth wallet data received:', {
        wallet_type: accountData.wallet_data.wallet_type,
        wallet_address: accountData.wallet_data.wallet_address,
        nickname: accountData.wallet_data.nickname,
      });
    }
    
    // Create PublicAPI instance (this will have access to server-side env vars)
    const publicAPI = new PublicAPI();
    
    // Call the backend signin API with wallet data
    const response: AccountAccessResponse = await publicAPI.signInOrRegister(accountData);

    // Check if this is a new user (first time signup)
    const isNewUser = !response.account?.finished_onboarding;
    const workspaceId = response.account?.workspaces?.[0]?.id;
    const userEmail = (accountData.metadata?.email as string) || '';

    // Create session in memory store
    const sessionId = sessionStore.createSession({
      access_token: accessToken,
      account_id: response.account?.id,
      user_id: response.user?.id,
      workspace_id: workspaceId,
      email: userEmail,
    });
    
    console.log('✅ [Session Debug] Created session:', {
      sessionId: sessionId.substring(0, 20) + '...',
      email: userEmail,
      accountId: response.account?.id,
      userId: response.user?.id,
      workspaceId: workspaceId,
      backendResponse: {
        hasAccount: !!response.account,
        hasUser: !!response.user,
        finishedOnboarding: response.account?.finished_onboarding
      }
    });
    console.log('🔍 [Session Debug] Session store stats after creation:', sessionStore.getStats());

    // Log wallet creation status for new users
    if (isNewUser && accountData.wallet_data) {
      console.log('✅ Web3Auth wallet data sent to backend for processing during signin');
    }

    // Create response with lightweight session cookie
    const nextResponse = NextResponse.json(response);
    
    // Set only session ID in cookie (lightweight and secure)
    nextResponse.cookies.set('cyphera-session', sessionId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: '/',
    });
    
    console.log('🍪 [Session Debug] Cookie set with session ID:', sessionId.substring(0, 20) + '...');
    
    return nextResponse;
    
  } catch (error) {
    console.error('❌ Server-side signin failed:', error);
    
    const message = error instanceof Error ? error.message : 'Failed to sign in';
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
} 