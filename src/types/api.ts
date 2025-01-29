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
  metadata?: Record<string, unknown>;
}

/**
 * Response structure from the account creation API
 */
export interface AccountResponse {
  id: string;
  object: string;
  name: string;
  account_type: AccountType;
  business_name?: string;
  business_type?: string;
  website_url?: string;
  support_email?: string;
  support_phone?: string;
  metadata?: Record<string, unknown>;
  created: number;
  updated: number;
}
