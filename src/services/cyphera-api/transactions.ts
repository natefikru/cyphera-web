import { CypheraAPI } from './api';
import type {
  TransactionDetails,
  TransactionPaginationParams,
  PaginatedTransactionResponse,
} from '@/types/api';

/**
 * Transactions API class for handling transaction-related API requests
 * Extends the base CypheraAPI class
 */
export class TransactionsAPI extends CypheraAPI {
  /**
   * Gets transactions for the current workspace with pagination
   * @param params - Pagination parameters (page and limit)
   * @returns Promise with the transactions response and pagination metadata
   * @throws Error if the request fails
   */
  async getTransactions(params?: TransactionPaginationParams): Promise<{
    transactions: TransactionDetails[];
    pagination: {
      currentPage: number;
      perPage: number;
      totalItems: number;
      totalPages: number;
    };
  }> {
    if (!this.access_token) {
      throw new Error('No access token provided');
    }

    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());

    try {
      const response = await fetch(
        `${this.baseUrl}/subscription-events?${queryParams.toString()}`,
        {
          method: 'GET',
          headers: this.getHeaders(),
          cache: 'no-store', // Disable caching as we want fresh data
        }
      );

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
      console.error('Transactions fetch failed:', error);
      throw error;
    }
  }

  /**
   * Gets a single transaction by ID
   * @param transactionId - The ID of the transaction to fetch
   * @returns Promise with the transaction response
   * @throws Error if the request fails
   */
  async getTransactionById(transactionId: string): Promise<TransactionDetails> {
    if (!this.access_token) {
      throw new Error('No access token provided');
    }

    try {
      const response = await fetch(`${this.baseUrl}/subscription-events/${transactionId}`, {
        method: 'GET',
        headers: this.getHeaders(),
        cache: 'no-store',
      });

      return await this.handleResponse<TransactionDetails>(response);
    } catch (error) {
      console.error('Transaction fetch failed:', error);
      throw error;
    }
  }
}
