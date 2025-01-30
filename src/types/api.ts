/**
 * Account types as defined in the API
 */
export enum AccountType {
  ADMIN = 'admin',
  MERCHANT = 'merchant',
}

/**
 * Request payload for creating an account
 */
export interface CreateAccountRequest {
  name: string;
  account_type: AccountType;
  description?: string;
  business_name?: string;
  business_type?: string;
  website_url?: string;
  support_email?: string;
  support_phone?: string;
  finished_onboarding?: boolean;
  metadata?: Record<string, unknown>;
}

/**
 * Response structure for account data
 */
export interface AccountResponse {
  id: string;
  object: string;
  name: string;
  account_type: string;
  business_name?: string;
  business_type?: string;
  website_url?: string;
  support_email?: string;
  support_phone?: string;
  finished_onboarding: boolean;
  metadata?: Record<string, unknown>;
  created: number;
  updated: number;
}

/**
 * Response structure for user data
 */
export interface UserResponse {
  id: string;
  object: string;
  auth0_id: string;
  email: string;
  first_name?: string;
  last_name?: string;
  display_name?: string;
  picture_url?: string;
  phone?: string;
  timezone?: string;
  locale?: string;
  email_verified: boolean;
  two_factor_enabled: boolean;
  status: string;
  metadata?: Record<string, unknown>;
  created: number;
  updated: number;
}

/**
 * Response structure for workspace data
 */
export interface WorkspaceResponse {
  id: string;
  object: string;
  name: string;
  description?: string;
  business_name: string;
  business_type?: string;
  website_url?: string;
  support_email?: string;
  support_phone?: string;
  account_id: string;
  metadata?: Record<string, unknown>;
  livemode: boolean;
  created: number;
  updated: number;
}

/**
 * Combined response structure for account initialization
 */
export interface InitializeAccountResponse {
  account: AccountResponse;
  user: UserResponse;
  workspace: WorkspaceResponse;
}
