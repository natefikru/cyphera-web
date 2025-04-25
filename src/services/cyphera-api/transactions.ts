import { CypheraAPI, UserRequestContext } from './api';
import { v4 as uuidv4 } from 'uuid';
import type {
  TransactionDetails,
  TransactionPaginationParams,
  PaginatedTransactionResponse,
  CircleTransactionResponse,
  CircleEstimatedFee,
  CircleTransactionFeeLevel,
} from '@/types/api';

/**
 * Transactions API class for handling transaction-related API requests
 * Extends the base CypheraAPI class (STATELESS regarding user)
 */
export class TransactionsAPI extends CypheraAPI {
  /**
   * Gets Cyphera (subscription) transactions for the current workspace with pagination
   * @param context - The user request context (token, IDs)
   * @param params - Pagination parameters
   * @returns Promise with the transactions response and pagination metadata
   * @throws Error if the request fails
   */
  async getTransactions(
    context: UserRequestContext,
    params?: TransactionPaginationParams
  ): Promise<{
    transactions: TransactionDetails[];
    pagination: {
      currentPage: number;
      perPage: number;
      totalItems: number;
      totalPages: number;
    };
  }> {
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    const url = `${this.baseUrl}/subscription-events/transactions?${queryParams.toString()}`;

    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: this.getHeaders(context),
        cache: 'no-store',
      });

      const data = await this.handleResponse<PaginatedTransactionResponse>(response);

      return {
        transactions: data.data,
        pagination: {
          currentPage: data.pagination.current_page,
          perPage: data.pagination.per_page,
          totalItems: data.pagination.total_items,
          totalPages: data.pagination.total_pages,
        },
      };
    } catch (error) {
      console.error('Cyphera Transactions fetch failed:', error);
      throw error;
    }
  }

  /**
   * Gets a single Cyphera (subscription) transaction by ID
   * @param context - The user request context (token, IDs)
   * @param transactionId - The ID of the transaction to fetch
   * @returns Promise with the transaction response
   * @throws Error if the request fails
   */
  async getTransactionById(
    context: UserRequestContext,
    transactionId: string
  ): Promise<TransactionDetails> {
    try {
      const response = await fetch(`${this.baseUrl}/subscription-events/${transactionId}`, {
        method: 'GET',
        headers: this.getHeaders(context),
        cache: 'no-store',
      });
      return await this.handleResponse<TransactionDetails>(response);
    } catch (error) {
      console.error('Cyphera Transaction fetch failed:', error);
      throw error;
    }
  }

  /**
   * Gets transactions for a specific Circle wallet
   * Requires user context passed to backend.
   * @param context - The user request context (token, IDs)
   * @param walletId - The Circle wallet ID
   * @returns Promise with the transactions list
   * @throws Error if the request fails
   */
  async getCircleWalletTransactions(context: UserRequestContext, walletId: string): Promise<any[]> {
    console.warn(
      `STUB: Fetching transactions for Circle wallet: ${walletId}. Requires backend implementation.`
    );
    try {
      const response = await fetch(`${this.baseUrl}/circle/wallets/${walletId}/transactions`, {
        method: 'GET',
        headers: this.getHeaders(context),
      });
      const data = await this.handleResponse<{ data: any[] }>(response);
      return data.data;
    } catch (error) {
      console.error('Circle Wallet Transactions fetch failed:', error);
      throw error;
    }
  }

  /**
   * Validates a blockchain address.
   * Uses public headers (API key) via backend.
   * @param address - The address to validate
   * @param blockchain - The blockchain to validate against
   * @returns Promise with validation result
   * @throws Error if the request fails
   */
  async validateAddress(address: string, blockchain: string): Promise<{ isValid: boolean }> {
    console.warn(
      `STUB: Validating address ${address} on ${blockchain}. Requires backend implementation.`
    );
    try {
      const response = await fetch(`${this.baseUrl}/circle/addresses/validate`, {
        method: 'POST',
        headers: this.getPublicHeaders(),
        body: JSON.stringify({ address, blockchain }),
      });
      return await this.handleResponse<{ isValid: boolean }>(response);
    } catch (error) {
      console.error('Address validation failed:', error);
      throw error;
    }
  }

  /**
   * Estimates fees for a Circle transaction.
   * Uses public headers (API key) via backend.
   * @param params - Transaction parameters for fee estimation
   * @returns Promise with fee estimate for different levels
   * @throws Error if the request fails
   */
  async estimateTransactionFee(params: {
    wallet_id: string;
    destination_address: string;
    token_id?: string;
    amount: string;
    blockchain: string;
  }): Promise<CircleEstimatedFee> {
    console.warn(
      `STUB: Estimating fee for ${params.amount} on ${params.blockchain}. Requires backend implementation.`
    );
    try {
      const response = await fetch(`${this.baseUrl}/circle/transactions/estimate-fee`, {
        method: 'POST',
        headers: this.getPublicHeaders(),
        body: JSON.stringify(params),
      });
      return await this.handleResponse<CircleEstimatedFee>(response);
    } catch (error) {
      console.error('Fee estimation failed:', error);
      throw error;
    }
  }

  /**
   * Creates a Circle wallet transaction challenge.
   * Requires user context passed to backend.
   * @param context - The user request context (token, IDs)
   * @param params - Transaction parameters
   * @returns Promise with transaction creation result (challenge ID)
   * @throws Error if the request fails
   */
  async createCircleTransaction(
    context: UserRequestContext,
    params: {
      wallet_id: string;
      destination_address: string;
      amounts: string[];
      fee_level: CircleTransactionFeeLevel;
      token_id?: string;
      ref_id?: string;
    }
  ): Promise<CircleTransactionResponse> {
    console.warn(`STUB: Creating Circle transaction challenge. Requires backend implementation.`);
    try {
      const requestBody = { ...params, idempotency_key: uuidv4() };
      const response = await fetch(`${this.baseUrl}/circle/transactions`, {
        method: 'POST',
        headers: this.getHeaders(context),
        body: JSON.stringify(requestBody),
      });
      return await this.handleResponse<CircleTransactionResponse>(response);
    } catch (error) {
      console.error('Circle Transaction creation failed:', error);
      throw error;
    }
  }
}
