import { CypheraAPI } from './api';

/**
 * Circle API Types
 */

// Circle User Response
export interface CircleUserResponse {
  data: {
    user: {
      id: string;
      status: string;
      pinStatus: string;
      secretsStatus: string;
      userChecksStatus: string;
      accountType: string;
      createDate: string;
      updateDate: string;
    };
  };
}

// Circle Create User Request
export interface CreateUserWithPinAuthRequest {
  external_user_id: string;
}

// Pin Details
export interface PinDetails {
  failedAttempts: number;
  lockedDate: string;
  lockedExpiryDate: string;
  lastLockOverrideDate: string;
}

// Circle User Data
export interface CircleUserData {
  id: string;
  createDate: string;
  pinStatus: string;
  status: string;
  securityQuestionStatus: string;
  isPinSetUp: boolean;
  pinDetails: PinDetails;
  securityQuestionDetails: PinDetails;
}

// Token Data
export interface TokenData {
  userToken: string;
  encryptionKey: string;
}
// Circle User Token Response
export interface CircleUserTokenResponse {
  data: {
    userToken: string;
    encryptionKey: string;
  };
}

// Circle Challenge Response
export interface CircleChallengeResponse {
  data: {
    challenge: {
      id: string;
      status: string;
      createDate: string;
      updateDate: string;
      expireDate: string;
    };
  };
}

export interface CircleCreateChallengeResponse {
  data: {
    challengeId: string;
  };
}

// Circle User Initialization Response
export interface CircleUserInitResponse {
  data: {
    challengeId: string;
  };
  message?: string;
}

// Circle Create Wallets Request
interface CreateWalletsRequest {
  idempotency_key: string;
  blockchains: string[];
  account_type?: string;
  user_token: string;
  metadata?: Array<{
    name: string;
    ref_id: string;
  }>;
}

// Circle Create Wallets Response
export interface CircleCreateWalletsResponse {
  challenge_id: string;
  message?: string;
}

// Circle Wallet Response from the API
export interface CircleWalletResponse {
  data: {
    wallet: CircleWallet;
  };
}

// Circle Wallet List Response
export interface CircleWalletListResponse {
  data: {
    wallets: CircleWallet[];
  };
  pagination?: {
    hasBefore?: boolean;
    hasAfter?: boolean;
    before?: string;
    after?: string;
  };
}

// Circle Wallet
export interface CircleWallet {
  id: string;
  custodyType: string;
  address: string;
  blockchain: string;
  accountType: string;
  updateDate: string;
  createDate: string;
  state: string;
  walletSetId?: string;
}

// Circle Wallet Balance
interface WalletBalance {
  amount: string;
  token: {
    id: string;
    symbol: string;
    decimals: number;
    isNative: boolean;
    blockchain: string;
    address?: string;
    standard?: string;
  } | null;
}

// Circle Wallet Balance Response
export interface CircleWalletBalanceResponse {
  data: {
    balances: WalletBalance[];
  };
  pagination?: {
    hasBefore?: boolean;
    hasAfter?: boolean;
    before?: string;
    after?: string;
  };
}

// Circle Transaction Types
export interface CircleTransaction {
  id: string;
  abiFunctionSignature?: string;
  abiParameters?: string[];
  amounts?: string[];
  amountInUSD?: string;
  blockHash?: string;
  blockHeight?: number;
  blockchain: string;
  contractAddress?: string;
  createDate: string;
  custodyType: string;
  destinationAddress?: string;
  errorReason?: string;
  errorDetails?: string;
  estimatedFee?: {
    gasLimit: string;
    gasPrice?: string;
    maxFee?: string;
    priorityFee?: string;
    baseFee?: string;
    networkFee?: string;
  };
  feeLevel?: string;
  firstConfirmDate?: string;
  networkFee?: string;
  networkFeeInUSD?: string;
  nfts?: string[];
  operation: string;
  refId?: string;
  sourceAddress?: string;
  state: string;
  tokenId?: string;
  transactionType: string;
  txHash?: string;
  updateDate: string;
  userId: string;
  walletId: string;
  transactionScreeningEvaluation?: {
    ruleName: string;
    actions: string[];
    screeningDate: string;
    reasons: {
      source: string;
      sourceValue: string;
      riskScore: string;
      riskCategories: string[];
      type: string;
    }[];
  };
}

// Circle Transaction List Response
export interface CircleTransactionListResponse {
  data: {
    transactions: CircleTransaction[];
  };
  pagination?: {
    hasBefore?: boolean;
    hasAfter?: boolean;
    before?: string;
    after?: string;
  };
}

// Initialize User Request
interface InitializeUserRequest {
  idempotency_key: string;
  account_type?: string;
  blockchains: string[];
  metadata?: Array<{
    name: string;
    ref_id: string;
  }>;
}

/**
 * CircleAPI class for handling Circle wallet-related API requests
 * Extends the base CypheraAPI class
 */
export class CircleAPI extends CypheraAPI {
  // User management

  /**
   * Creates a Circle user with PIN authentication
   * @param externalUserId - External user ID for identifying the user
   * @returns Promise with the user and token details
   * @throws Error if the request fails
   */
  async createUser(externalUserId: string): Promise<CircleUserData> {
    if (!this.access_token) {
      throw new Error('No access token provided');
    }

    try {
      const request: CreateUserWithPinAuthRequest = {
        external_user_id: externalUserId,
      };

      const response = await fetch(`${this.baseUrl}/circle/users`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(request),
      });

      return await this.handleResponse<CircleUserData>(response);
    } catch (error) {
      console.error('Failed to create Circle user:', error);
      throw error;
    }
  }

  /**
   * Gets a Circle user by token
   * @returns Promise with the user details
   * @throws Error if the request fails
   */
  async getUserByToken(): Promise<CircleUserResponse> {
    if (!this.access_token) {
      throw new Error('No access token provided');
    }

    try {
      const response = await fetch(`${this.baseUrl}/circle/users/token`, {
        method: 'GET',
        headers: this.getHeaders(),
      });

      return await this.handleResponse<CircleUserResponse>(response);
    } catch (error) {
      console.error('Failed to get user by token:', error);
      throw error;
    }
  }

  /**
   * Gets a Circle user by ID
   * @param userId - The Circle user ID
   * @returns Promise with the user details
   * @throws Error if the request fails
   */
  async getUserById(userId: string): Promise<CircleUserResponse> {
    if (!this.access_token) {
      throw new Error('No access token provided');
    }

    try {
      const response = await fetch(`${this.baseUrl}/circle/users/${userId}`, {
        method: 'GET',
        headers: this.getHeaders(),
      });

      return await this.handleResponse<CircleUserResponse>(response);
    } catch (error) {
      console.error('Failed to get user by ID:', error);
      throw error;
    }
  }

  /**
   * Creates a token for a Circle user
   * @param userId - The Circle user ID
   * @returns Promise with the token details
   * @throws Error if the request fails
   */
  async createUserToken(userId: string): Promise<CircleUserTokenResponse> {
    if (!this.access_token) {
      throw new Error('No access token provided');
    }

    try {
      const response = await fetch(`${this.baseUrl}/circle/users/${userId}/token`, {
        method: 'POST',
        headers: this.getHeaders(),
      });

      return await this.handleResponse<CircleUserTokenResponse>(response);
    } catch (error) {
      console.error('Failed to create user token:', error);
      throw error;
    }
  }

  // User initialization
  async initializeUser(request: InitializeUserRequest): Promise<CircleUserInitResponse> {
    if (!this.access_token) {
      throw new Error('No access token provided');
    }

    try {
      const response = await fetch(`${this.baseUrl}/circle/users/initialize`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(request),
      });

      return await this.handleResponse<CircleUserInitResponse>(response);
    } catch (error) {
      console.error('Failed to initialize user:', error);
      throw error;
    }
  }

  // Challenge management

  /**
   * Gets a Circle challenge by ID
   * @param challengeId - The challenge ID
   * @returns Promise with the challenge details
   * @throws Error if the request fails
   */
  async getChallenge(challengeId: string): Promise<CircleChallengeResponse> {
    if (!this.access_token) {
      throw new Error('No access token provided');
    }

    try {
      const response = await fetch(`${this.baseUrl}/circle/challenges/${challengeId}`, {
        method: 'GET',
        headers: this.getHeaders(),
      });

      return await this.handleResponse<CircleChallengeResponse>(response);
    } catch (error) {
      console.error('Failed to get challenge:', error);
      throw error;
    }
  }

  /**
   * Creates a PIN challenge for setting up a new PIN
   * @param idempotencyKey - Unique key to ensure idempotency
   * @returns Promise with the challenge details
   * @throws Error if the request fails
   */
  async createPinChallenge(
    idempotencyKey: string,
    userToken: string
  ): Promise<CircleCreateChallengeResponse> {
    if (!this.access_token) {
      throw new Error('No access token provided');
    }

    try {
      const response = await fetch(`${this.baseUrl}/circle/users/pin/create`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({ idempotency_key: idempotencyKey, user_token: userToken }),
      });

      return await this.handleResponse<CircleCreateChallengeResponse>(response);
    } catch (error) {
      console.error('Failed to create PIN challenge:', error);
      throw error;
    }
  }

  /**
   * Creates a PIN restore challenge
   * @param idempotencyKey - Unique key to ensure idempotency
   * @returns Promise with the challenge details
   * @throws Error if the request fails
   */
  async createPinRestoreChallenge(idempotencyKey: string): Promise<CircleChallengeResponse> {
    if (!this.access_token) {
      throw new Error('No access token provided');
    }

    try {
      const response = await fetch(`${this.baseUrl}/circle/users/pin/restore`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({ idempotency_key: idempotencyKey }),
      });

      return await this.handleResponse<CircleChallengeResponse>(response);
    } catch (error) {
      console.error('Failed to create PIN restore challenge:', error);
      throw error;
    }
  }

  /**
   * Updates a PIN via a challenge
   * @param idempotencyKey - Unique key to ensure idempotency
   * @returns Promise with the challenge details
   * @throws Error if the request fails
   */
  async updatePinChallenge(idempotencyKey: string): Promise<CircleChallengeResponse> {
    if (!this.access_token) {
      throw new Error('No access token provided');
    }

    try {
      const response = await fetch(`${this.baseUrl}/circle/users/pin/update`, {
        method: 'PUT',
        headers: this.getHeaders(),
        body: JSON.stringify({ idempotency_key: idempotencyKey }),
      });

      return await this.handleResponse<CircleChallengeResponse>(response);
    } catch (error) {
      console.error('Failed to update PIN challenge:', error);
      throw error;
    }
  }

  // Wallet management

  /**
   * Creates Circle wallets
   * @param request - Wallet creation request details
   * @returns Promise with the wallet creation details
   * @throws Error if the request fails
   */
  async createWallets(request: CreateWalletsRequest): Promise<CircleCreateWalletsResponse> {
    if (!this.access_token) {
      throw new Error('No access token provided');
    }

    console.log('request', request);

    try {
      const response = await fetch(`${this.baseUrl}/circle/wallets`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(request),
      });

      return await this.handleResponse<CircleCreateWalletsResponse>(response);
    } catch (error) {
      console.error('Failed to create wallets:', error);
      throw error;
    }
  }

  /**
   * Lists Circle wallets
   * @param params - Optional parameters for filtering wallets
   * @returns Promise with the wallet list
   * @throws Error if the request fails
   */
  async listCircleWallets(params?: {
    address?: string;
    blockchain?: string;
    pageSize?: number;
    pageBefore?: string;
    pageAfter?: string;
  }): Promise<CircleWalletListResponse> {
    if (!this.access_token) {
      throw new Error('No access token provided');
    }

    try {
      // Build query parameters
      const queryParams = new URLSearchParams();

      if (params) {
        if (params.address) queryParams.append('address', params.address);
        if (params.blockchain) queryParams.append('blockchain', params.blockchain);
        if (params.pageSize) queryParams.append('pageSize', params.pageSize.toString());
        if (params.pageBefore) queryParams.append('pageBefore', params.pageBefore);
        if (params.pageAfter) queryParams.append('pageAfter', params.pageAfter);
      }

      const url = `${this.baseUrl}/circle/wallets${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;

      const response = await fetch(url, {
        method: 'GET',
        headers: this.getHeaders(),
      });

      return await this.handleResponse<CircleWalletListResponse>(response);
    } catch (error) {
      console.error('Failed to list Circle wallets:', error);
      throw error;
    }
  }

  /**
   * Gets a Circle wallet by ID
   * @param walletId - The wallet ID to retrieve
   * @returns Promise with the wallet details
   * @throws Error if the request fails
   */
  async getCircleWallet(walletId: string): Promise<CircleWalletResponse> {
    if (!this.access_token) {
      throw new Error('No access token provided');
    }

    try {
      const response = await fetch(`${this.baseUrl}/circle/wallets/${walletId}`, {
        method: 'GET',
        headers: this.getHeaders(),
      });

      return await this.handleResponse<CircleWalletResponse>(response);
    } catch (error) {
      console.error('Failed to get Circle wallet:', error);
      throw error;
    }
  }

  /**
   * Gets the balances for a Circle wallet
   * @param walletId - The wallet ID to get balances for
   * @param params - Optional parameters for filtering balances
   * @returns Promise with the wallet balances
   * @throws Error if the request fails
   */
  async getWalletBalance(
    walletId: string,
    params?: {
      includeAll?: boolean;
      name?: string;
      tokenAddress?: string;
      standard?: string;
      pageSize?: number;
      pageBefore?: string;
      pageAfter?: string;
    }
  ): Promise<CircleWalletBalanceResponse> {
    if (!this.access_token) {
      throw new Error('No access token provided');
    }

    try {
      // Build query parameters
      const queryParams = new URLSearchParams();

      if (params) {
        if (params.includeAll !== undefined)
          queryParams.append('includeAll', params.includeAll.toString());
        if (params.name) queryParams.append('name', params.name);
        if (params.tokenAddress) queryParams.append('tokenAddress', params.tokenAddress);
        if (params.standard) queryParams.append('standard', params.standard);
        if (params.pageSize) queryParams.append('pageSize', params.pageSize.toString());
        if (params.pageBefore) queryParams.append('pageBefore', params.pageBefore);
        if (params.pageAfter) queryParams.append('pageAfter', params.pageAfter);
      }

      const url = `${this.baseUrl}/circle/wallets/${walletId}/balances${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;

      const response = await fetch(url, {
        method: 'GET',
        headers: this.getHeaders(),
      });

      return await this.handleResponse<CircleWalletBalanceResponse>(response);
    } catch (error) {
      console.error('Failed to get wallet balances:', error);
      throw error;
    }
  }

  /**
   * Lists transactions for a user with optional filtering
   * @param params - Optional parameters for filtering transactions
   * @returns Promise with the transaction list
   * @throws Error if the request fails
   */
  async listTransactions(params?: {
    blockchain?: string;
    destinationAddress?: string;
    includeAll?: boolean;
    operation?: string;
    state?: string;
    txHash?: string;
    txType?: string;
    userId?: string;
    walletIds?: string | string[];
    from?: string; // ISO 8601 date format
    to?: string; // ISO 8601 date format
    pageSize?: number;
    pageBefore?: string;
    pageAfter?: string;
  }): Promise<CircleTransactionListResponse> {
    if (!this.access_token) {
      throw new Error('No access token provided');
    }

    try {
      // Construct query params
      const queryParams = new URLSearchParams();

      if (params) {
        if (params.blockchain) queryParams.append('blockchain', params.blockchain);
        if (params.destinationAddress)
          queryParams.append('destinationAddress', params.destinationAddress);
        if (params.includeAll !== undefined)
          queryParams.append('includeAll', params.includeAll.toString());
        if (params.operation) queryParams.append('operation', params.operation);
        if (params.state) queryParams.append('state', params.state);
        if (params.txHash) queryParams.append('txHash', params.txHash);
        if (params.txType) queryParams.append('txType', params.txType);
        if (params.userId) queryParams.append('userId', params.userId);

        // Handle walletIds (can be a single string or array)
        if (params.walletIds) {
          if (Array.isArray(params.walletIds)) {
            queryParams.append('walletIds', params.walletIds.join(','));
          } else {
            queryParams.append('walletIds', params.walletIds);
          }
        }

        if (params.from) queryParams.append('from', params.from);
        if (params.to) queryParams.append('to', params.to);
        if (params.pageSize) queryParams.append('pageSize', params.pageSize.toString());
        if (params.pageBefore) queryParams.append('pageBefore', params.pageBefore);
        if (params.pageAfter) queryParams.append('pageAfter', params.pageAfter);
      }

      // Make the API call to our backend
      const response = await fetch(
        `${this.baseUrl}/circle/transactions${queryParams.toString() ? `?${queryParams.toString()}` : ''}`,
        {
          method: 'GET',
          headers: this.getHeaders(),
        }
      );

      return await this.handleResponse<CircleTransactionListResponse>(response);
    } catch (error) {
      console.error('Failed to list transactions:', error);
      throw error;
    }
  }

  /**
   * Gets a transaction by ID
   * @param transactionId - The transaction ID
   * @returns Promise with the transaction details
   * @throws Error if the request fails
   */
  async getTransaction(
    transactionId: string
  ): Promise<{ data: { transaction: CircleTransaction } }> {
    if (!this.access_token) {
      throw new Error('No access token provided');
    }

    try {
      const response = await fetch(`${this.baseUrl}/circle/transactions/${transactionId}`, {
        method: 'GET',
        headers: this.getHeaders(),
      });

      return await this.handleResponse<{ data: { transaction: CircleTransaction } }>(response);
    } catch (error) {
      console.error('Failed to get transaction:', error);
      throw error;
    }
  }

  /**
   * Creates a transaction for a wallet
   * @param params - Transaction parameters
   * @returns Promise with the transaction creation result
   * @throws Error if the request fails
   */
  async createTransaction(params: {
    idempotency_key: string;
    wallet_id: string;
    amounts: string[];
    destination_address: string;
    token_id?: string;
    fee_level: 'LOW' | 'MEDIUM' | 'HIGH';
    ref_id?: string;
  }): Promise<{ challenge_id: string; message?: string }> {
    if (!this.access_token) {
      throw new Error('No access token provided');
    }

    try {
      const response = await fetch(`${this.baseUrl}/circle/transactions`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(params),
      });

      return await this.handleResponse<{ challenge_id: string; message?: string }>(response);
    } catch (error) {
      console.error('Failed to create transaction:', error);
      throw error;
    }
  }

  /**
   * Estimates fees for a transaction
   * @param params - Transaction parameters for fee estimation
   * @returns Promise with estimated fees
   * @throws Error if the request fails
   */
  async estimateFee(params: {
    wallet_id: string;
    destination_address: string;
    token_id?: string;
    amount: string;
    blockchain: string;
  }): Promise<{
    low: { amount: string; amountInUSD: string };
    medium: { amount: string; amountInUSD: string };
    high: { amount: string; amountInUSD: string };
  }> {
    if (!this.access_token) {
      throw new Error('No access token provided');
    }

    try {
      const response = await fetch(`${this.baseUrl}/circle/transactions/estimate-fee`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(params),
      });

      return await this.handleResponse<{
        low: { amount: string; amountInUSD: string };
        medium: { amount: string; amountInUSD: string };
        high: { amount: string; amountInUSD: string };
      }>(response);
    } catch (error) {
      console.error('Failed to estimate fee:', error);
      throw error;
    }
  }

  /**
   * Validates an address
   * @param address - The address to validate
   * @param blockchain - The blockchain to validate against
   * @returns Promise with validation result
   * @throws Error if the request fails
   */
  async validateAddress(address: string, blockchain: string): Promise<{ isValid: boolean }> {
    if (!this.access_token) {
      throw new Error('No access token provided');
    }

    try {
      const response = await fetch(`${this.baseUrl}/circle/addresses/validate`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({
          address,
          blockchain,
        }),
      });

      return await this.handleResponse<{ isValid: boolean }>(response);
    } catch (error) {
      console.error('Failed to validate address:', error);
      throw error;
    }
  }
}
