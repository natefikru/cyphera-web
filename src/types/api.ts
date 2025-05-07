import { IntervalType, ProductType } from '@/lib/constants/products';
import type { Delegation } from '@metamask/delegation-toolkit';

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
export interface AccountRequest {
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
 * Request payload for onboarding a new user
 */
export interface AccountOnboardingRequest {
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  postal_code?: string;
  country?: string;
  first_name?: string;
  last_name?: string;
  wallet_address?: string;
  finished_onboarding?: boolean;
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
  supabase_id: string;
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
export interface FullAccountResponse {
  account: AccountResponse;
  user: UserResponse;
  workspaces: WorkspaceResponse[];
}

/**
 * Generic account response
 */
export interface AccountMessageResponse {
  message: string;
}

/**
 * Request payload for creating/updating a customer
 */
export interface CustomerRequest {
  external_id?: string;
  email: string; // required, must be valid email
  name?: string;
  phone?: string;
  description?: string;
  balance_in_pennies?: number; // int32
  currency?: string; // required if balance_in_pennies is set
  default_source_id?: string; // must be valid UUID if provided
  invoice_prefix?: string;
  next_invoice_sequence?: number; // int32
  tax_exempt?: boolean;
  tax_ids?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
  livemode?: boolean;
}

/**
 * Common pagination response interface
 */
export interface PaginatedResponse<T> {
  object: string;
  data: T[];
  has_more: boolean;
  total: number;
}

/**
 * Response structure for customer data
 */
export interface CustomerResponse {
  id: string;
  object: string;
  workspace_id: string;
  external_id?: string;
  email: string;
  name?: string;
  phone?: string;
  description?: string;
  metadata?: Record<string, string>;
  balance_in_pennies: number;
  currency: string;
  default_source?: string;
  invoice_prefix?: string;
  next_invoice_number: number;
  tax_exempt: boolean;
  tax_ids?: Record<string, string>;
  livemode: boolean;
  created: number;
  workspace_name?: string;
  business_name?: string;
}

/**
 * Customer type used in the UI
 */
export interface Customer extends CustomerResponse {
  // UI specific fields
  name: string;
  email: string;
  balance: number;
}

/**
 * Product token response structure
 */
export interface ProductTokenResponse {
  id: string;
  product_id: string;
  network_id: string;
  token_id: string;
  token_name?: string;
  token_symbol?: string;
  contract_address?: string;
  gas_token?: boolean;
  chain_id?: number;
  network_name?: string;
  network_type?: string;
  active: boolean;
  created_at: number;
  updated_at: number;
}

/**
 * Request payload for creating a product token
 */
export interface CreateProductTokenRequest {
  product_id: string;
  network_id: string;
  token_id: string;
  active: boolean;
}

/**
 * Request payload for updating a product token
 */
export interface UpdateProductTokenRequest {
  active: boolean;
}

/**
 * Request payload for creating a product
 */
export interface ProductRequest {
  name: string;
  wallet_id: string;
  description?: string;
  product_type: ProductType;
  interval_type?: IntervalType;
  currency: string;
  term_length?: number;
  price_in_pennies: number;
  image_url?: string;
  url?: string;
  merchant_paid_gas: boolean;
  active: boolean;
  metadata?: Record<string, unknown>;
  product_tokens?: CreateProductTokenRequest[];
}

/**
 * Request payload for updating a product
 */
export interface UpdateProductRequest {
  name?: string;
  wallet_id?: string;
  description?: string;
  product_type?: ProductType;
  interval_type?: IntervalType;
  currency?: string;
  term_length?: number | null;
  price_in_pennies?: number;
  image_url?: string;
  url?: string;
  merchant_paid_gas?: boolean;
  active?: boolean;
  metadata?: Record<string, unknown>;
  product_tokens?: CreateProductTokenRequest[];
}

/**
 * Response structure for product data
 */
export interface ProductResponse {
  id: string;
  object: string;
  workspace_id: string;
  wallet_id: string;
  name: string;
  description?: string;
  product_type: ProductType;
  interval_type?: IntervalType;
  currency: string;
  term_length?: number;
  price_in_pennies: number;
  image_url?: string;
  url?: string;
  merchant_paid_gas: boolean;
  active: boolean;
  metadata?: Record<string, unknown>;
  created_at: number;
  updated_at: number;
  product_tokens?: ProductTokenResponse[];
}

/**
 * Product type used in the UI
 */
export interface Product extends ProductResponse {
  // UI specific fields
  price: number; // price_in_pennies converted to dollars
  wallet_id: string; // wallet ID associated with the product
}

/**
 * API Error response structure
 */
export interface APIError {
  error: string;
  code?: string;
  details?: Record<string, string>;
}

/**
 * Response structure for token data
 */
export interface TokenResponse {
  id: string;
  object: string;
  network_id: string;
  gas_token: boolean;
  name: string;
  symbol: string;
  contract_address: string;
  active: boolean;
  created_at: number;
  updated_at: number;
}

/**
 * Response structure for network data
 */
export interface NetworkResponse {
  id: string;
  object: string;
  name: string;
  type: string;
  network_type: string;
  circle_network_type: string;
  block_explorer_url: string;
  is_testnet: boolean;
  chain_id: number;
  active: boolean;
  created_at: number;
  updated_at: number;
  tokens: TokenResponse[];
}

/**
 * Response structure for wallet data
 */
export interface WalletResponse {
  id: string;
  object: string;
  account_id: string;
  wallet_type: string; // 'wallet' or 'circle_wallet'
  wallet_address: string;
  network_type: string;
  network_id?: string;
  nickname?: string;
  ens?: string;
  is_primary: boolean;
  verified: boolean;
  last_used_at?: number;
  metadata?: Record<string, unknown>;
  circle_data?: CircleWalletData; // Only present for circle wallets
  created_at: number;
  updated_at: number;
}

/**
 * Circle-specific wallet data
 */
export interface CircleWalletData {
  circle_wallet_id: string;
  circle_user_id: string;
  chain_id: number;
  state: string;
}

/**
 * Response structure for wallet list operations
 */
export interface WalletListResponse {
  object: string;
  data: WalletResponse[];
}

/**
 * Request payload for creating a wallet
 */
export interface CreateWalletRequest {
  wallet_type: string; // 'wallet' or 'circle_wallet'
  wallet_address: string;
  network_type: string;
  network_id: string;
  nickname?: string;
  ens?: string;
  is_primary: boolean;
  verified: boolean;
  metadata?: Record<string, unknown>;
  // Circle wallet specific fields
  circle_user_id?: string;
  circle_wallet_id?: string;
  chain_id?: number;
  state?: string;
}

/**
 * Request payload for updating a wallet
 */
export interface UpdateWalletRequest {
  nickname?: string;
  ens?: string;
  is_primary?: boolean;
  verified?: boolean;
  metadata?: Record<string, unknown>;
  // Circle wallet specific fields
  state?: string;
}

/**
 * Network types supported by the system
 */
export enum NetworkType {
  EVM = 'evm',
  SOLANA = 'solana',
  COSMOS = 'cosmos',
  BITCOIN = 'bitcoin',
  POLKADOT = 'polkadot',
}

/**
 * Public Product Token Response from the API
 */
export interface PublicProductTokenResponse {
  product_token_id: string;
  network_id: string;
  network_name: string;
  network_chain_id: string;
  token_address: string;
  token_id: string;
  token_name: string;
  token_symbol: string;
  token_image_url: string;
  token_decimals: number;
}

/**
 * Public Product Response from the API
 */
export interface PublicProductResponse {
  product_id: string;
  account_id: string;
  workspace_id: string;
  wallet_address: string;
  name: string;
  description: string;
  product_type: string;
  interval_type?: string;
  currency: string;
  term_length?: number;
  price_in_pennies: number;
  image_url?: string;
  merchant_paid_gas: boolean;
  product_tokens?: PublicProductTokenResponse[];
}

/**
 * Subscription status types
 */
export type SubscriptionStatus = 'active' | 'canceled' | 'past_due' | 'expired';

/**
 * Transaction type types
 */
export type TransactionType = 'charge' | 'refund' | 'transfer' | 'deposit';

/**
 * Transaction status types
 */
export type TransactionStatus = 'succeeded' | 'failed' | 'pending' | 'processing';

/**
 * Transaction interface
 */
export interface Transaction {
  id: string;
  date: string;
  type: TransactionType;
  amount: number;
  status: TransactionStatus;
  customer: string;
  description: string;
  paymentMethod: string;
  // Circle wallet specific fields
  walletId?: string;
  blockchain?: string;
  sourceAddress?: string;
  destinationAddress?: string;
  tokenSymbol?: string;
  txHash?: string;
}

/**
 * Represents a subscription from the API with detailed information
 */
export interface SubscriptionDetails {
  id: string;
  status: SubscriptionStatus;
  current_period_start: string;
  current_period_end: string;
  next_redemption_date: string | null;
  total_redemptions: number;
  total_amount_in_cents: number;
  customer_id: string;
  customer_name: string | null;
  customer_email: string | null;
  product_id: string;
  product_name: string;
  product_type: string;
  interval_type: string | null;
  price_in_pennies: number;
  token_symbol: string;
  token_address: string;
  network_name: string;
  network_type: string;
  chain_id: number;
  customer_wallet_address: string | null;
}

/**
 * Pagination parameters for subscription list requests
 */
export interface SubscriptionPaginationParams {
  page?: number;
  limit?: number;
}

/**
 * Response for paginated subscription requests
 */
export interface PaginatedSubscriptionResponse {
  data: SubscriptionDetails[];
  pagination: {
    current_page: number;
    per_page: number;
    total_items: number;
    total_pages: number;
  };
}

/**
 * Subscription event/transaction types
 */
export type SubscriptionEventType = 'redeemed' | 'failed' | 'failed_redemption';

/**
 * Represents a transaction/subscription event from the API with detailed information
 */
export interface TransactionDetails {
  id: string;
  event_type: SubscriptionEventType;
  transaction_hash: string | null;
  amount_in_cents: number;
  occurred_at: string;
  error_message: string | null;
  subscription_id: string;
  subscription_status: SubscriptionStatus;
  customer_id: string;
  customer_name: string | null;
  customer_email: string | null;
  product_id: string;
  product_name: string;
  product_type: string;
  interval_type: string | null;
  token_symbol: string;
  token_address: string;
  network_name: string;
  network_type: string;
  chain_id: number;
  customer_wallet_address: string | null;
}

/**
 * Pagination parameters for transaction list requests
 */
export interface TransactionPaginationParams {
  page?: number;
  limit?: number;
}

/**
 * Response for paginated transaction requests
 */
export interface PaginatedTransactionResponse {
  data: TransactionDetails[];
  pagination: {
    current_page: number;
    per_page: number;
    total_items: number;
    total_pages: number;
  };
}

// Circle transaction related types

/**
 * Fee levels for Circle transactions
 */
export type CircleTransactionFeeLevel = 'LOW' | 'MEDIUM' | 'HIGH';

/**
 * Estimated fee response from Circle API
 */
export interface CircleEstimatedFee {
  low: {
    amount: string;
    amountInUSD: string;
  };
  medium: {
    amount: string;
    amountInUSD: string;
  };
  high: {
    amount: string;
    amountInUSD: string;
  };
}

/**
 * Circle transaction creation request
 */
export interface CircleTransactionRequest {
  idempotency_key: string;
  amounts: string[];
  destination_address: string;
  token_id?: string;
  wallet_id: string;
  fee_level: CircleTransactionFeeLevel;
  ref_id?: string;
}

/**
 * Circle transaction creation response
 */
export interface CircleTransactionResponse {
  challenge_id: string;
  message?: string;
}

// Add the CircleTransaction interface
export interface CircleTransaction {
  id: string;
  walletId: string;
  destinationAddress?: string;
  amounts?: string[];
  state: string;
  errorReason?: string;
  createDate: string;
  txHash?: string;
}

/**
 * Request payload for token price
 */
export interface TokenQuotePayload {
  fiat_symbol: string; // if provided, the conversion amount is in USD or EUR
  token_symbol: string; // The symbol of the token to convert TO (e.g. USDC, USDT, ETH, BTC, etc.)
}

/**
 * Response structure for token price
 */
export interface TokenQuoteResponse {
  fiat_symbol: string;
  token_symbol: string;
  token_amount_in_fiat: number;
}

// Subscription types that match the Go backend
export interface SubscribeRequest {
  subscriber_address: string;
  product_token_id: string;
  token_amount: string;
  delegation: Delegation;
}
