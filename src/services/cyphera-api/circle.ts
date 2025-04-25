import { CypheraAPI, UserRequestContext } from './api';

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

// Circle Requeset with Idempotency Key and Circle User Token
export interface CircleRequestWithIdempotencyKeyAndToken {
  idempotency_key: string;
  user_token: string;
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
export interface CreateWalletsRequest {
  idempotency_key: string;
  blockchains: string[];
  account_type: string;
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

// Request for initializing user
// Export this interface
export interface InitializeUserRequest {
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
 * Extends the base CypheraAPI class (STATELESS regarding user)
 * Uses Public Headers (Admin API Key) for backend communication.
 */
export class CircleAPI extends CypheraAPI {
  // User management

  /**
   * Creates a Circle user via the backend proxy.
   * Requires workspaceId in the path.
   */
  async createUser(
    workspaceId: string,
    request: CreateUserWithPinAuthRequest
  ): Promise<CircleUserData> {
    if (!workspaceId) throw new Error('Workspace ID is required');
    try {
      // Use workspaceId in path, use public headers
      const response = await fetch(`${this.baseUrl}/admin/circle/users/${workspaceId}`, {
        method: 'POST',
        headers: this.getPublicHeaders(),
        body: JSON.stringify(request),
      });
      // Assuming backend returns CircleUserData directly or within a data object
      // Adjust this based on actual backend response structure if necessary
      const result = await this.handleResponse<{ data: CircleUserData } | CircleUserData>(response);
      return 'data' in result ? result.data : result;
    } catch (error) {
      console.error('Failed to create Circle user:', error);
      throw error;
    }
  }

  /**
   * Gets the user's details from Circle via backend user token endpoint.
   * Requires workspaceId in the path. Uses public headers for the call to *our* backend.
   */
  async getUserByToken(context: UserRequestContext): Promise<CircleUserResponse> {
    if (!context.workspace_id) throw new Error('Workspace ID is required in context');
    try {
      // Use workspaceId in path, use public headers
      const response = await fetch(
        `${this.baseUrl}/admin/circle/users/${context.workspace_id}/token`,
        {
          method: 'GET',
          // Backend route requires user_token header, which *should* be in getHeaders
          // BUT user asked for public headers only. This might fail if backend strictly enforces user_token header.
          headers: this.getPublicHeaders(),
        }
      );
      return await this.handleResponse<CircleUserResponse>(response);
    } catch (error) {
      console.error('Failed to get user by token:', error);
      throw error;
    }
  }

  /**
   * Gets a specific user by ID.
   * Uses public headers.
   */
  async getUserById(userId: string): Promise<CircleUserResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/admin/circle/users/${userId}`, {
        method: 'GET',
        headers: this.getPublicHeaders(),
      });
      return await this.handleResponse<CircleUserResponse>(response);
    } catch (error) {
      console.error('Failed to get user by ID:', error);
      throw error;
    }
  }

  /**
   * Creates a token for a Circle user.
   * Requires workspaceId in the path. Uses public headers.
   */
  async createUserToken(
    workspaceId: string,
    request: CreateUserWithPinAuthRequest
  ): Promise<CircleUserTokenResponse> {
    if (!workspaceId) throw new Error('Workspace ID is required');
    try {
      const response = await fetch(`${this.baseUrl}/admin/circle/users/${workspaceId}/token`, {
        method: 'POST',
        headers: this.getPublicHeaders(),
        body: JSON.stringify(request),
      });
      return await this.handleResponse<CircleUserTokenResponse>(response);
    } catch (error) {
      console.error('Failed to create user token:', error);
      throw error;
    }
  }

  /**
   * Initializes a Circle user.
   * Requires workspaceId in the path. Uses public headers for the call to *our* backend.
   */
  async initializeUser(
    context: UserRequestContext,
    request: InitializeUserRequest
  ): Promise<CircleUserInitResponse> {
    if (!context.workspace_id) throw new Error('Workspace ID is required in context');
    try {
      // Use workspaceId in path, use public headers
      const response = await fetch(
        `${this.baseUrl}/admin/circle/users/${context.workspace_id}/initialize`,
        {
          method: 'POST',
          headers: this.getPublicHeaders(),

          body: JSON.stringify(request),
        }
      );
      return await this.handleResponse<CircleUserInitResponse>(response);
    } catch (error) {
      console.error('Failed to initialize user:', error);
      throw error;
    }
  }

  // Challenge management

  /**
   * Gets a Circle challenge by ID.
   * Requires workspaceId in the path. Uses public headers for the call to *our* backend.
   */
  async getChallenge(
    context: UserRequestContext,
    challengeId: string
  ): Promise<CircleChallengeResponse> {
    if (!context.workspace_id) throw new Error('Workspace ID is required in context');
    try {
      // Use workspaceId in path, use public headers
      const response = await fetch(
        `${this.baseUrl}/circle/${context.workspace_id}/challenges/${challengeId}`,
        {
          method: 'GET',
          headers: this.getPublicHeaders(),
        }
      );
      return await this.handleResponse<CircleChallengeResponse>(response);
    } catch (error) {
      console.error('Failed to get challenge:', error);
      throw error;
    }
  }

  /**
   * Creates a PIN challenge for setting up a new PIN.
   * Requires workspaceId in the path. Uses public headers for the call to *our* backend.
   */
  async createPinChallenge(
    workspaceId: string,
    request: CircleRequestWithIdempotencyKeyAndToken
  ): Promise<CircleCreateChallengeResponse> {
    if (!workspaceId) throw new Error('Workspace ID is required in context');
    try {
      // Use workspaceId in path, use public headers
      const response = await fetch(`${this.baseUrl}/admin/circle/users/${workspaceId}/pin/create`, {
        method: 'POST',
        // Backend route requires user_token header, which *should* be in getHeaders
        // BUT user asked for public headers only. This might fail if backend strictly enforces user_token header.
        headers: this.getPublicHeaders(),
        // Go type RequestWithIdempotencyKey includes user_token in body
        body: JSON.stringify(request),
      });
      return await this.handleResponse<CircleCreateChallengeResponse>(response);
    } catch (error) {
      console.error('Failed to create PIN challenge:', error);
      throw error;
    }
  }

  /**
   * Creates a PIN restore challenge.
   * Requires workspaceId in the path. Uses public headers for the call to *our* backend.
   */
  async createPinRestoreChallenge(
    context: UserRequestContext,
    idempotencyKey: string
  ): Promise<CircleChallengeResponse> {
    // Assuming this still returns full challenge
    if (!context.workspace_id) throw new Error('Workspace ID is required in context');
    try {
      // Use workspaceId in path, use public headers
      const response = await fetch(
        `${this.baseUrl}/admin/circle/users/${context.workspace_id}/pin/restore`,
        {
          method: 'POST',
          // Backend route requires user_token header, which *should* be in getHeaders
          // BUT user asked for public headers only. This might fail if backend strictly enforces user_token header.
          headers: {
            ...this.getPublicHeaders(),
            'X-Idempotency-Key': idempotencyKey,
          },
          // Go type RequestWithIdempotencyKey includes user_token in body
          body: JSON.stringify({
            idempotency_key: idempotencyKey,
            workspace_id: context.workspace_id, // Use token from context here
          }),
        }
      );
      return await this.handleResponse<CircleChallengeResponse>(response);
    } catch (error) {
      console.error('Failed to create PIN restore challenge:', error);
      throw error;
    }
  }

  /**
   * Updates a PIN via a challenge.
   * Requires workspaceId in the path. Uses public headers for the call to *our* backend.
   */
  async updatePinChallenge(
    context: UserRequestContext,
    idempotencyKey: string
  ): Promise<CircleChallengeResponse> {
    // Assuming this still returns full challenge
    if (!context.workspace_id) throw new Error('Workspace ID is required in context');
    try {
      // Use workspaceId in path, use public headers
      const response = await fetch(
        `${this.baseUrl}/admin/circle/users/${context.workspace_id}/pin/update`,
        {
          method: 'PUT',
          // Backend route requires user_token header, which *should* be in getHeaders
          // BUT user asked for public headers only. This might fail if backend strictly enforces user_token header.
          headers: {
            ...this.getPublicHeaders(),
            'X-Idempotency-Key': idempotencyKey,
          },
          // Go type RequestWithIdempotencyKey includes user_token in body
          body: JSON.stringify({
            idempotency_key: idempotencyKey,
            workspace_id: context.workspace_id, // Use token from context here
          }),
        }
      );
      return await this.handleResponse<CircleChallengeResponse>(response);
    } catch (error) {
      console.error('Failed to update PIN challenge:', error);
      throw error;
    }
  }

  // Wallet management

  /**
   * Creates Circle wallets.
   * Requires workspaceId in the path. Uses public headers for the call to *our* backend.
   */
  async createWallets(
    workspace_id: string,
    params: CreateWalletsRequest
  ): Promise<CircleCreateWalletsResponse> {
    if (!workspace_id) throw new Error('Workspace ID is required in context');
    try {
      // Use workspaceId in path, use public headers
      const response = await fetch(`${this.baseUrl}/admin/circle/wallets/${workspace_id}`, {
        method: 'POST',
        headers: this.getPublicHeaders(),
        body: JSON.stringify(params), // Send the params object
      });
      return await this.handleResponse<CircleCreateWalletsResponse>(response);
    } catch (error) {
      console.error('Failed to create wallets:', error);
      throw error;
    }
  }

  /**
   * Lists Circle wallets.
   * Requires workspaceId in the path. Uses public headers for the call to *our* backend.
   */
  async listCircleWallets(
    context: UserRequestContext,
    params?: {
      address?: string;
      blockchain?: string;
      pageSize?: number; // Mapped to page_size
      pageBefore?: string; // Mapped to page_before
      pageAfter?: string; // Mapped to page_after
    }
  ): Promise<CircleWalletListResponse> {
    if (!context.workspace_id) throw new Error('Workspace ID is required in context');
    try {
      const queryParams = new URLSearchParams();
      if (params?.address) queryParams.append('address', params.address);
      if (params?.blockchain) queryParams.append('blockchain', params.blockchain);
      // Map frontend names to backend names
      if (params?.pageSize) queryParams.append('page_size', params.pageSize.toString());
      if (params?.pageBefore) queryParams.append('page_before', params.pageBefore);
      if (params?.pageAfter) queryParams.append('page_after', params.pageAfter);

      const queryString = queryParams.toString();
      const url = `${this.baseUrl}/admin/circle/wallets/${context.workspace_id}${queryString ? `?${queryString}` : ''}`;

      // Use workspaceId in path, use public headers
      const response = await fetch(url, {
        method: 'GET',
        headers: this.getPublicHeaders(),
      });
      return await this.handleResponse<CircleWalletListResponse>(response);
    } catch (error) {
      console.error('Failed to list Circle wallets:', error);
      throw error;
    }
  }

  /**
   * Gets a specific Circle wallet.
   * Uses public headers for the call to *our* backend.
   */
  async getCircleWallet(
    context: UserRequestContext, // Keep context to potentially get user_token if needed by header
    walletId: string
  ): Promise<CircleWalletResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/admin/circle/wallets/${walletId}`, {
        method: 'GET',
        headers: this.getPublicHeaders(),
      });
      return await this.handleResponse<CircleWalletResponse>(response);
    } catch (error) {
      console.error('Failed to get Circle wallet:', error);
      throw error;
    }
  }

  /**
   * Gets balances for a specific Circle wallet.
   * Uses public headers for the call to *our* backend.
   */
  async getWalletBalance(
    context: UserRequestContext, // Keep context to potentially get user_token if needed by header
    walletId: string,
    params?: {
      include_all?: boolean; // Use backend query param name
      name?: string;
      token_address?: string; // Use backend query param name
      standard?: string;
      page_size?: number; // Use backend query param name
      page_before?: string; // Use backend query param name
      page_after?: string; // Use backend query param name
    }
  ): Promise<CircleWalletBalanceResponse> {
    try {
      const queryParams = new URLSearchParams();
      // Use backend query param names
      if (params?.include_all !== undefined)
        queryParams.append('include_all', String(params.include_all));
      if (params?.name) queryParams.append('name', params.name);
      if (params?.token_address) queryParams.append('token_address', params.token_address);
      if (params?.standard) queryParams.append('standard', params.standard);
      if (params?.page_size) queryParams.append('page_size', params.page_size.toString());
      if (params?.page_before) queryParams.append('page_before', params.page_before);
      if (params?.page_after) queryParams.append('page_after', params.page_after);

      const queryString = queryParams.toString();
      const url = `${this.baseUrl}/admin/circle/wallets/${walletId}/balances${queryString ? `?${queryString}` : ''}`;

      const response = await fetch(url, {
        method: 'GET',
        headers: this.getPublicHeaders(),
      });
      return await this.handleResponse<CircleWalletBalanceResponse>(response);
    } catch (error) {
      console.error('Failed to get wallet balances:', error);
      throw error;
    }
  }

  /**
   * Lists transactions.
   * Uses public headers for the call to *our* backend.
   */
  async listTransactions(
    context: UserRequestContext, // Keep context to potentially get user_token if needed by header
    params?: {
      blockchain?: string;
      destination_address?: string; // Use backend query param name
      include_all?: boolean; // Use backend query param name
      operation?: string;
      state?: string;
      tx_hash?: string; // Use backend query param name
      tx_type?: string; // Use backend query param name
      user_id?: string; // Use backend query param name
      wallet_ids?: string; // Use backend query param name (comma separated)
      from?: string;
      to?: string;
      page_size?: number; // Use backend query param name
      page_before?: string; // Use backend query param name
      page_after?: string; // Use backend query param name
    }
  ): Promise<CircleTransactionListResponse> {
    try {
      const queryParams = new URLSearchParams();
      // Use backend query param names
      if (params?.blockchain) queryParams.append('blockchain', params.blockchain);
      if (params?.destination_address)
        queryParams.append('destination_address', params.destination_address);
      if (params?.include_all !== undefined)
        queryParams.append('include_all', String(params.include_all));
      if (params?.operation) queryParams.append('operation', params.operation);
      if (params?.state) queryParams.append('state', params.state);
      if (params?.tx_hash) queryParams.append('tx_hash', params.tx_hash);
      if (params?.tx_type) queryParams.append('tx_type', params.tx_type);
      if (params?.user_id) queryParams.append('user_id', params.user_id);
      if (params?.wallet_ids) queryParams.append('wallet_ids', params.wallet_ids);
      if (params?.from) queryParams.append('from', params.from);
      if (params?.to) queryParams.append('to', params.to);
      if (params?.page_size) queryParams.append('page_size', params.page_size.toString());
      if (params?.page_before) queryParams.append('page_before', params.page_before);
      if (params?.page_after) queryParams.append('page_after', params.page_after);

      const queryString = queryParams.toString();
      const url = `${this.baseUrl}/admin/circle/transactions${queryString ? `?${queryString}` : ''}`;

      const response = await fetch(url, {
        method: 'GET',
        headers: this.getPublicHeaders(),
      });
      return await this.handleResponse<CircleTransactionListResponse>(response);
    } catch (error) {
      console.error('Failed to list transactions:', error);
      throw error;
    }
  }

  /**
   * Gets a specific transaction.
   * Uses public headers for the call to *our* backend.
   */
  async getTransaction(
    context: UserRequestContext, // Keep context to potentially get user_token if needed by header
    transactionId: string
  ): Promise<{ data: { transaction: CircleTransaction } }> {
    try {
      const response = await fetch(`${this.baseUrl}/admin/circle/transactions/${transactionId}`, {
        method: 'GET',
        headers: this.getPublicHeaders(),
      });
      return await this.handleResponse<{ data: { transaction: CircleTransaction } }>(response);
    } catch (error) {
      console.error('Failed to get transaction:', error);
      throw error;
    }
  }
  /**
   * Estimates fees for a transfer transaction.
   * Uses public headers for the call to *our* backend.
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
    try {
      const response = await fetch(
        `${this.baseUrl}/admin/circle/transactions/transfer/estimate-fee`,
        {
          method: 'POST',
          headers: this.getPublicHeaders(), // Use public headers
          body: JSON.stringify(params),
        }
      );
      // Adjust based on actual backend response structure
      const result = await this.handleResponse<{ data: any } | any>(response);
      return 'data' in result ? result.data : result;
    } catch (error) {
      console.error('Failed to estimate fee:', error);
      throw error;
    }
  }

  /**
   * Validates an address.
   * Uses public headers.
   */
  async validateAddress(address: string, blockchain: string): Promise<{ isValid: boolean }> {
    // Request body type if needed
    const requestBody = { address, blockchain };
    try {
      const response = await fetch(`${this.baseUrl}/admin/circle/transactions/validate-address`, {
        method: 'POST',
        headers: this.getPublicHeaders(),
        body: JSON.stringify(requestBody),
      });
      // Adjust based on actual backend response structure
      const result = await this.handleResponse<
        { data: { isValid: boolean } } | { isValid: boolean }
      >(response);
      return 'data' in result ? result.data : result;
    } catch (error) {
      console.error('Failed to validate address:', error);
      throw error;
    }
  }
}
