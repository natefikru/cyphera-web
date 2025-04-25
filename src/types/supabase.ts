import type { User } from '@supabase/auth-helpers-nextjs';

/**
 * Extended User interface with custom metadata fields
 * This includes the fields that are stored in user_metadata by our application
 */
export interface CypheraUser extends User {
  // Custom metadata fields that we store in Supabase user_metadata
  user_id?: string;
  account_id?: string;
  workspace_id?: string;
  finished_onboarding?: boolean;
  email_verified?: boolean;

  // Add access token that's available on the server
  access_token?: string;
}

/**
 * Type for user data passed to the API client
 */
export interface CypheraSupabaseUser extends User {
  user_id: string;
  account_id: string;
  workspace_id: string;
  access_token: string;
}

export interface SupabaseSession {
  user: CypheraSupabaseUser | null;
  error: Error | null;
}
