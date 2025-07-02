// Temporary stub file for Web3Auth migration
// TODO: Replace with proper Web3Auth session management

/**
 * Mock user type for Web3Auth migration
 * Matches the original CypheraUser interface structure
 */
export interface CypheraUser {
  id: string;
  email: string;
  name?: string;
  // Custom metadata fields that were stored in Supabase user_metadata
  user_id?: string;
  account_id?: string;
  workspace_id?: string;
  finished_onboarding?: boolean;
  email_verified?: boolean;
  access_token?: string;
  // Additional fields to match Supabase User interface
  aud?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  user_metadata?: any;
}

/**
 * Mock session type for Web3Auth migration
 */
export interface CypheraSession {
  user: CypheraUser;
  access_token: string;
}

/**
 * Temporary stub - gets mock session during Web3Auth migration
 */
export async function getSession(): Promise<CypheraSession | null> {
  // TODO: Implement Web3Auth session retrieval
  console.log('getSession: Returning mock session during Web3Auth migration');
  return null;
}

/**
 * Temporary stub - gets mock user during Web3Auth migration
 */
export async function getUser(): Promise<CypheraUser | null> {
  // TODO: Implement Web3Auth user retrieval
  console.log('getUser: Returning mock user during Web3Auth migration');
  return null;
}

/**
 * Temporary stub - gets mock user profile during Web3Auth migration
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars, @typescript-eslint/no-explicit-any
export async function getUserProfileById(_userId: string): Promise<any> {
  // TODO: Implement proper user profile retrieval
  console.log('getUserProfileById: Returning mock profile during Web3Auth migration');
  return { data: null, error: null };
}

/**
 * Temporary stub - gets mock current user profile during Web3Auth migration
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function getCurrentUserProfile(): Promise<any | null> {
  // TODO: Implement proper current user profile retrieval
  console.log('getCurrentUserProfile: Returning mock profile during Web3Auth migration');
  return null;
}
