import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import type { CypheraWeb3AuthUser } from '@/types/auth';

/**
 * Server-only utility to require authentication
 * This throws redirect if user is not authenticated
 */
export async function requireAuth(): Promise<CypheraWeb3AuthUser> {
  const cookieStore = cookies();

  // Check for Web3Auth session token
  const authToken = cookieStore.get('web3auth_token')?.value;

  if (!authToken) {
    redirect('/');
  }

  // TODO: Validate the Web3Auth JWT token and return user data
  // This is a placeholder until Web3Auth JWT validation is implemented
  return {
    id: 'web3auth-user',
    email: 'user@example.com',
    name: 'Web3Auth User',
    emailVerified: true,
    user_id: 'web3auth-user',
    account_id: 'web3auth-account',
    workspace_id: 'web3auth-workspace',
    finished_onboarding: true,
    access_token: authToken,
  };
}
