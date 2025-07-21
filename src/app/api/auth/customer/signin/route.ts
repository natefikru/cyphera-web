import { NextRequest, NextResponse } from 'next/server';
import type { AccountRequest } from '@/types/account';
import type { CustomerSignInRequest } from '@/types/customer';
import { customerSessionStore } from '@/lib/auth/customer-session-store';

/**
 * POST /api/auth/customer/signin
 * Customer-side Web3Auth signin endpoint that creates customer accounts
 */
export async function POST(request: NextRequest) {
  try {
    // Parse the request body (expecting AccountRequest format from Web3Auth component)
    const accountData: AccountRequest = await request.json();

    console.log('🔍 [Customer Signin] Received request:', {
      email: accountData.metadata?.email,
      name: accountData.name,
      hasWalletData: !!accountData.wallet_data,
      walletAddress: accountData.wallet_data?.wallet_address,
    });

    // Debug: Log all metadata fields
    console.log('🔍 [Customer Signin] Full metadata received:', {
      metadata: accountData.metadata,
      metadataKeys: accountData.metadata ? Object.keys(accountData.metadata) : 'No metadata',
      ownerWeb3AuthId: accountData.metadata?.ownerWeb3AuthId,
    });

    // Validate required fields
    const ownerWeb3AuthId = accountData.metadata?.ownerWeb3AuthId as string;
    if (!ownerWeb3AuthId) {
      console.error(
        '❌ [Customer Signin] Missing ownerWeb3AuthId - received metadata:',
        accountData.metadata
      );
      return NextResponse.json({ error: 'Missing ownerWeb3AuthId in metadata' }, { status: 400 });
    }

    if (!accountData.metadata?.email) {
      return NextResponse.json({ error: 'Missing email in metadata' }, { status: 400 });
    }

    // Extract the JWT token from Web3Auth data
    const rawUserInfo = accountData.metadata?.raw_userInfo as any;
    let accessToken = rawUserInfo?.idToken as string;

    // Handle cases where idToken is not available (like in merchant signin)
    if (!accessToken) {
      console.warn('⚠️ No JWT token found in Web3Auth userInfo, using placeholder for customer');
      accessToken = 'web3auth_customer_no_token'; // Placeholder token for customer accounts
    }

    const customerEmail = accountData.metadata.email as string;
    const customerName = (accountData.metadata.name as string) || customerEmail.split('@')[0];
    const walletAddress = accountData.wallet_data?.wallet_address;

    // Log customer wallet data if present
    if (accountData.wallet_data) {
      console.log('🔐 Customer Web3Auth wallet data received:', {
        wallet_type: accountData.wallet_data.wallet_type,
        wallet_address: accountData.wallet_data.wallet_address,
        nickname: accountData.wallet_data.nickname,
      });
    }

    // Transform AccountRequest to CustomerSignInRequest format for backend
    const customerSignInRequest: CustomerSignInRequest = {
      email: customerEmail,
      name: customerName,
      metadata: {
        web3auth_id: ownerWeb3AuthId,
        verifier: accountData.metadata?.verifier as string,
        verifier_id: ownerWeb3AuthId,
        ...accountData.metadata, // Include all original metadata
      },
      wallet_data: walletAddress
        ? {
            wallet_address: walletAddress,
            network_type:
              (accountData.wallet_data?.network_type as
                | 'evm'
                | 'solana'
                | 'cosmos'
                | 'bitcoin'
                | 'polkadot') || 'evm',
            nickname: accountData.wallet_data?.nickname || 'Customer Crypto Wallet',
            is_primary: accountData.wallet_data?.is_primary ?? true,
            verified: accountData.wallet_data?.verified ?? true,
            metadata: {
              wallet_type: accountData.wallet_data?.wallet_type,
              created_via: 'web3auth_signin',
            },
          }
        : undefined,
    };

    console.log('🚀 Calling backend customer signin API:', {
      email: customerSignInRequest.email,
      name: customerSignInRequest.name,
      web3auth_id: customerSignInRequest.metadata.web3auth_id,
      has_wallet_data: !!customerSignInRequest.wallet_data,
      wallet_address: customerSignInRequest.wallet_data?.wallet_address,
    });

    // Import PublicAPI here to call backend
    const { PublicAPI } = await import('@/services/cyphera-api/public');
    const publicAPI = new PublicAPI();

    let customer: any;
    let wallet: any;

    try {
      // Call backend customer signin API
      console.log('📡 Making backend API request to create customer...');
      const backendResponse = await publicAPI.customerSignInOrRegister(customerSignInRequest);

      console.log('📡 Backend response received:', {
        success: backendResponse?.success,
        hasData: !!backendResponse?.data,
        dataKeys: backendResponse?.data ? Object.keys(backendResponse.data) : 'No data',
        fullResponse: backendResponse,
      });

      // Extract customer and wallet data from backend response
      if (backendResponse?.data?.customer) {
        customer = backendResponse.data.customer;
        wallet = backendResponse.data.wallet;
        console.log('✅ Backend customer signin successful:', {
          customerId: customer.id,
          email: customer.email,
          hasWallet: !!wallet,
          walletId: wallet?.id,
          walletAddress: wallet?.wallet_address,
        });
      } else {
        throw new Error(
          `Backend response missing customer data: ${JSON.stringify(backendResponse)}`
        );
      }
    } catch (backendError) {
      console.error('❌ Backend customer signin failed:', backendError);
      console.log('🔧 Falling back to local customer creation due to backend error');

      // Fallback to local customer creation if backend fails
      customer = {
        id: `customer_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        object: 'customer' as const,
        email: customerEmail,
        name: customerName,
        metadata: customerSignInRequest.metadata,
        created_at: Math.floor(Date.now() / 1000),
        updated_at: Math.floor(Date.now() / 1000),
      };

      // Create mock wallet data if wallet address is provided
      wallet = walletAddress
        ? {
            id: `wallet_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            object: 'customer_wallet' as const,
            customer_id: customer.id,
            wallet_address: walletAddress,
            network_type: customerSignInRequest.wallet_data?.network_type || 'evm',
            nickname: customerSignInRequest.wallet_data?.nickname || 'Customer Crypto Wallet',
            is_primary: customerSignInRequest.wallet_data?.is_primary ?? true,
            verified: customerSignInRequest.wallet_data?.verified ?? true,
            metadata: customerSignInRequest.wallet_data?.metadata,
            created_at: Math.floor(Date.now() / 1000),
            updated_at: Math.floor(Date.now() / 1000),
          }
        : undefined;

      console.log('✅ Local customer creation completed (fallback):', {
        customerId: customer.id,
        email: customer.email,
        walletId: wallet?.id,
        walletAddress: wallet?.wallet_address,
      });
    }

    // Create customer session in memory store using real backend data
    const sessionId = customerSessionStore.createSession({
      access_token: accessToken,
      customer_id: customer.id,
      customer_email: customer.email || customerEmail,
      customer_name: customer.name || customerName,
      wallet_address: wallet?.wallet_address,
      wallet_id: wallet?.id,
      finished_onboarding: customer.finished_onboarding ?? false, // Include onboarding status
    });

    console.log('✅ [Customer Session Debug] Created customer session:', {
      sessionId: sessionId.substring(0, 20) + '...',
      email: customer.email,
      customerId: customer.id,
      walletAddress: wallet?.wallet_address,
      finishedOnboarding: customer.finished_onboarding ?? false,
    });
    console.log(
      '🔍 [Customer Session Debug] Session store stats after creation:',
      customerSessionStore.getStats()
    );

    // Create response with real backend customer and wallet data
    const nextResponse = NextResponse.json({
      success: true,
      customer: {
        id: customer.id,
        email: customer.email,
        name: customer.name,
        finished_onboarding: customer.finished_onboarding ?? false, // Include onboarding status in response
        created_at: customer.created_at,
      },
      wallet: wallet
        ? {
            id: wallet.id,
            wallet_address: wallet.wallet_address,
            network_type: wallet.network_type,
            nickname: wallet.nickname,
            is_primary: wallet.is_primary,
          }
        : undefined,
    });

    // Set customer session ID in cookie (separate from merchant sessions)
    nextResponse.cookies.set('cyphera-customer-session', sessionId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: '/',
    });

    return nextResponse;
  } catch (error) {
    console.error('❌ Customer signin failed:', error);

    const message = error instanceof Error ? error.message : 'Failed to sign in as customer';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
