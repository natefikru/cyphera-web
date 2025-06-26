import { CypheraAPIClient } from '@/services/cyphera-api';
import { getSession } from '@/lib/auth/session';
import type { UserRequestContext } from '@/services/cyphera-api/api';

// Mark the file as server-only
export const dynamic = 'force-dynamic';

/**
 * Represents the necessary context for making authenticated API calls.
 */
interface AuthenticatedAPIContext {
  api: CypheraAPIClient; // The stateless API client instance
  userContext: UserRequestContext; // The context needed for authenticated calls
}

/**
 * Gets a stateless CypheraAPIClient instance and the required user context.
 * Server-side only function.
 * @returns Promise containing the API client and user context.
 * @throws Error if required session data is missing or invalid.
 */
export async function getAPIContext(): Promise<AuthenticatedAPIContext> {
  const session = await getSession();

  if (!session) {
    throw new Error('No active Web3Auth session');
  }

  // Check if token is expired
  if (Date.now() >= session.expiresAt) {
    throw new Error('Web3Auth session has expired');
  }

  // Create the context object to be passed into API methods
  const userContext: UserRequestContext = {
    access_token: session.token,
    user_id: session.user.id,
    account_id: 'web3auth-account', // TODO: Get from user profile
    workspace_id: 'web3auth-workspace', // TODO: Get from user profile
  };

  // Instantiate a new STATELESS client for this request
  const api = new CypheraAPIClient();

  // Return both the client and the context
  return {
    api,
    userContext,
  };
}
