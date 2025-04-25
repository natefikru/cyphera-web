import { CypheraAPIClient } from '@/services/cyphera-api';
import { createClient } from '@/lib/supabase/server';
// Remove getBaseAPI import if no longer needed for other purposes
// import { getBaseAPI } from './api-instance';
import type { UserRequestContext } from '@/services/cyphera-api/api'; // Import the context type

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
  const supabase = createClient();
  // Use getUser() to fetch authenticated user data and session
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError) throw new Error(`Auth Error: ${userError.message}`);
  if (!user) throw new Error('No authenticated user found');

  // Check authentication status based on `aud` property
  if (user.aud !== 'authenticated') throw new Error('User is not authenticated');

  // Access token is typically needed from the session, getUser might not directly provide it
  // We still need to retrieve the session for the token
  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError) throw new Error(`Session Error: ${sessionError.message}`);
  if (!session) throw new Error('No active session found for token retrieval');
  if (!session.access_token) throw new Error('Access token missing from session');

  const metadata = user.user_metadata || {};

  // Validate required metadata fields more strictly
  const account_id = metadata.account_id as string | undefined;
  const workspace_id = metadata.workspace_id as string | undefined;
  const user_id = metadata.user_id as string | undefined;

  // Note: Depending on API calls, some IDs might be optional. Adjust checks as needed.
  if (!account_id) throw new Error('Missing required session data: account_id');
  if (!workspace_id) throw new Error('Missing required session data: workspace_id');
  if (!user_id) throw new Error('Missing required session data: user_id');

  // Create the context object to be passed into API methods
  const userContext: UserRequestContext = {
    access_token: session.access_token, // Get token from the session
    account_id: account_id,
    workspace_id: workspace_id,
    user_id: user_id,
  };

  // Instantiate a new STATELESS client for this request
  const api = new CypheraAPIClient();

  // Return both the client and the context
  return {
    api,
    userContext,
  };
}
