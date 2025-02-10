import type { CypheraSupabaseUser } from '@/types/supabase';
import { CypheraAPIClient } from '@/services/cyphera-api';
import { createClient } from '@/lib/supabase/server';

/**
 * Singleton instance of the CypheraAPIClient
 * This ensures we only create one instance of the API client
 */
class CypheraAPIInstance {
  private static instance: CypheraAPIClient | null = null;

  /**
   * Get the singleton instance of CypheraAPIClient
   * Creates a new instance if one doesn't exist
   */
  public static getInstance(): CypheraAPIClient {
    if (!CypheraAPIInstance.instance) {
      CypheraAPIInstance.instance = new CypheraAPIClient();
    }
    return CypheraAPIInstance.instance;
  }

  /**
   * Update the API instance with new user data
   * This should be called whenever the session changes
   */
  public static updateUser(user: CypheraSupabaseUser | null): void {
    const api = CypheraAPIInstance.getInstance();
    if (user) {
      api.setRequestData(user);
    }
  }
}

/**
 * Get the CypheraAPIClient instance with required session data
 * This ensures all necessary data is set before making API requests
 * @throws Error if required session data is missing
 */
export async function getAPI(): Promise<CypheraAPIClient> {
  const supabase = createClient();

  // First get the authenticated user
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    throw new Error('No authenticated user found');
  }

  // Then get the session for the access token
  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError || !session) {
    throw new Error('No session found');
  }

  const metadata = user.user_metadata || {};

  if (
    !metadata.account_id ||
    !metadata.workspace_id ||
    !metadata.user_id ||
    !session.access_token
  ) {
    throw new Error('Missing required session data');
  }

  const api = CypheraAPIInstance.getInstance();
  api.setRequestData({
    ...user,
    access_token: session.access_token,
    account_id: metadata.account_id,
    workspace_id: metadata.workspace_id,
    user_id: metadata.user_id,
  });

  return api;
}

/**
 * Update the API instance with new user data
 * This should be called from middleware or session change handlers
 */
export function updateAPIUser(user: CypheraSupabaseUser | null): void {
  CypheraAPIInstance.updateUser(user);
}
