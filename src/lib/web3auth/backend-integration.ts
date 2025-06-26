import { jwtVerify, type JWTPayload } from 'jose';
import { createRemoteJWKSet } from 'jose';
import { getPublicAPI } from '@/lib/cyphera-api/public-api-instance';
import { AccountType, type AccountRequest } from '@/types/account';

// Web3Auth JWKS URL for JWT verification
const WEB3AUTH_JWKS_URL = `https://api-auth.web3auth.io/.well-known/jwks.json`;

// Create JWKS function for JWT verification
const JWKS = createRemoteJWKSet(new URL(WEB3AUTH_JWKS_URL));

/**
 * Web3Auth JWT payload structure
 */
interface Web3AuthJWTPayload extends JWTPayload {
  sub: string; // User ID
  email?: string;
  name?: string;
  profileImage?: string;
  aggregateVerifier?: string;
  verifier?: string;
  verifierId: string;
  typeOfLogin: string;
  wallets?: Array<{
    type: string;
    address: string;
    curve: string;
  }>;
}

/**
 * Verify Web3Auth JWT token
 */
export async function verifyWeb3AuthJWT(token: string): Promise<Web3AuthJWTPayload | null> {
  try {
    // First, let's decode the token to see its structure without verification
    const parts = token.split('.');
    if (parts.length !== 3) {
      throw new Error('Invalid JWT format');
    }

    const header = JSON.parse(atob(parts[0]));
    const payload = JSON.parse(atob(parts[1]));

    console.log('JWT Header:', header);
    console.log('JWT Payload:', payload);
    console.log('Expected audience:', process.env.NEXT_PUBLIC_WEB3AUTH_CLIENT_ID);

    // Try verification with the actual issuer and audience from the token
    const { payload: verifiedPayload } = await jwtVerify(token, JWKS, {
      issuer: payload.iss || 'https://api-auth.web3auth.io',
      audience: payload.aud || process.env.NEXT_PUBLIC_WEB3AUTH_CLIENT_ID,
    });

    return verifiedPayload as Web3AuthJWTPayload;
  } catch (error) {
    console.error('JWT verification failed:', error);
    console.error('Error details:', {
      message: error instanceof Error ? error.message : 'Unknown error',
      code: (error as any)?.code || 'UNKNOWN_CODE',
      token: token.substring(0, 50) + '...',
    });
    return null;
  }
}

/**
 * Extract user information from Web3Auth JWT payload
 */
export function extractUserInfo(payload: Web3AuthJWTPayload) {
  return {
    web3AuthId: payload.sub,
    email: payload.email || '',
    name: payload.name || '',
    profileImage: payload.profileImage || '',
    verifier: payload.verifier || '',
    verifierId: payload.verifierId,
    typeOfLogin: payload.typeOfLogin,
    wallets: payload.wallets || [],
  };
}

/**
 * Create or update user account with Web3Auth information
 */
export async function createOrUpdateWeb3AuthUser(payload: Web3AuthJWTPayload) {
  const userInfo = extractUserInfo(payload);
  const publicAPI = getPublicAPI();

  try {
    // Create new account using the existing signInOrRegister method
    const accountData: AccountRequest = {
      name: userInfo.name || userInfo.email || 'Web3Auth User',
      account_type: AccountType.MERCHANT, // Default to merchant for Web3Auth users
      description: `Web3Auth user authenticated via ${userInfo.typeOfLogin ?? 'web3auth'}`,
      finished_onboarding: false,
      metadata: {
        ownerWeb3AuthId: userInfo.web3AuthId,
        email: userInfo.email,
        authProvider: 'web3auth',
      },
    };

    // Validate required metadata
    if (!accountData.metadata?.ownerWeb3AuthId) {
      throw new Error('web3AuthId (ownerWeb3AuthId) missing from Web3Auth payload');
    }

    console.log('createOrUpdateWeb3AuthUser() debug:');
    console.log('  • web3AuthId:', userInfo.web3AuthId);
    console.log('  • verifierId:', userInfo.verifierId);
    console.log('  • typeOfLogin:', userInfo.typeOfLogin);
    console.log('  • AccountRequest payload:', accountData);

    console.log('Attempting to create account with data:', {
      name: accountData.name,
      account_type: accountData.account_type,
      description: accountData.description,
      finished_onboarding: accountData.finished_onboarding,
      metadata_keys: Object.keys(accountData.metadata || {}),
      metadata_preview: accountData.metadata,
    });

    const response = await publicAPI.signInOrRegister(accountData);

    console.log('Account creation successful:', {
      accountId: response.account?.id,
      userId: response.user?.id,
    });

    return response;
  } catch (error) {
    console.error('Error creating/updating Web3Auth user:', error);

    // Log more details about the error
    if (error instanceof Error) {
      console.error('Error message:', error.message);
      console.error('Error stack:', error.stack);
    }

    // If it's a fetch error, try to get response details
    if (error instanceof Response) {
      try {
        const errorText = await error.text();
        console.error('Response error details:', errorText);
      } catch {
        console.error('Could not parse error response');
      }
    }

    throw error;
  }
}

/**
 * Create Smart Account wallet for Web3Auth user
 * Note: This function will need to be implemented on the backend
 */
export async function createSmartAccountWallet(
  accountId: string,
  ownerAddress: string,
  chainId: number = 11155111 // Default to Sepolia
) {
  // TODO: Implement backend API endpoint for creating Smart Account wallets
  console.log('Creating Smart Account wallet for:', { accountId, ownerAddress, chainId });

  // For now, return a mock wallet structure
  return {
    id: `wallet_${Date.now()}`,
    account_id: accountId,
    owner_address: ownerAddress,
    chain_id: chainId,
    wallet_type: 'smart_account',
    is_primary: true,
    created_at: new Date().toISOString(),
  };
}

/**
 * Get user account by Web3Auth ID
 * Note: This function will need to be implemented on the backend
 */
export async function getUserByWeb3AuthId(web3AuthId: string) {
  // TODO: Implement backend API endpoint for fetching user by Web3Auth ID
  console.log('Fetching user by Web3Auth ID:', web3AuthId);
  return null;
}

/**
 * Link Smart Account address to existing user
 * Note: This function will need to be implemented on the backend
 */
export async function linkSmartAccountToUser(accountId: string, smartAccountAddress: string) {
  // TODO: Implement backend API endpoint for linking Smart Account to user
  console.log('Linking Smart Account to user:', { accountId, smartAccountAddress });
  return null;
}

/**
 * Validate Web3Auth session and get user account
 */
export async function validateWeb3AuthSession(token: string) {
  const payload = await verifyWeb3AuthJWT(token);

  if (!payload) {
    return null;
  }

  const user = await getUserByWeb3AuthId(payload.sub);
  return user;
}
