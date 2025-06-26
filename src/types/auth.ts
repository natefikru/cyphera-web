/**
 * Web3Auth user session type
 */
export interface Web3AuthUser {
  id: string;
  email: string;
  name?: string;
  picture?: string;
  emailVerified: boolean;
}

/**
 * Cyphera Web3Auth user with additional metadata
 */
export interface CypheraWeb3AuthUser extends Web3AuthUser {
  user_id: string;
  account_id: string;
  workspace_id: string;
  finished_onboarding?: boolean;
  access_token?: string;
}
