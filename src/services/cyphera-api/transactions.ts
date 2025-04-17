import { CypheraAPI } from './api';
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
        `${this.baseUrl}/subscription-events/transactions?${queryParams.toString()}`,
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

  /**
   * Gets transactions for a specific Circle wallet
   * @param walletId - The Circle wallet ID
   * @returns Promise with the transactions list
   * @throws Error if the request fails
   */
  async getCircleWalletTransactions(walletId: string): Promise<any[]> {
    if (!this.access_token) {
      throw new Error('No access token provided');
    }

    // Stub method - this will be implemented when the backend is ready
    console.log(`Fetching transactions for Circle wallet: ${walletId}`);

    // Return mock data
    return [
      {
        id: uuidv4(),
        date: new Date().toISOString(),
        type: 'transfer',
        amount: 10.0,
        status: 'succeeded',
        description: 'USDC Transfer',
        walletId,
        sourceAddress: '0x1234567890123456789012345678901234567890',
        destinationAddress: '0x0987654321098765432109876543210987654321',
        tokenSymbol: 'USDC',
        txHash: '0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890',
        blockchain: 'ETH-SEPOLIA',
      },
      {
        id: uuidv4(),
        date: new Date(Date.now() - 86400000).toISOString(), // 1 day ago
        type: 'deposit',
        amount: 100.0,
        status: 'succeeded',
        description: 'USDC Deposit',
        walletId,
        destinationAddress: '0x1234567890123456789012345678901234567890',
        tokenSymbol: 'USDC',
        txHash: '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef',
        blockchain: 'ETH-SEPOLIA',
      },
    ];
  }

  /**
   * Validates a blockchain address
   * @param address - The address to validate
   * @param blockchain - The blockchain to validate against (e.g., 'ETH-SEPOLIA')
   * @returns Promise with validation result
   * @throws Error if the request fails
   */
  async validateAddress(address: string, blockchain: string): Promise<{ isValid: boolean }> {
    if (!this.access_token) {
      throw new Error('No access token provided');
    }

    // Stub method - this will be implemented when the backend is ready
    console.log(`Validating address ${address} for blockchain ${blockchain}`);

    // Simple validation for EVM addresses (starts with 0x and has correct length)
    if (
      blockchain.startsWith('ETH') ||
      blockchain.startsWith('MATIC') ||
      blockchain.startsWith('ARB') ||
      blockchain.startsWith('BASE')
    ) {
      const isValid = address.startsWith('0x') && address.length === 42;
      return { isValid };
    }

    // For Solana addresses
    if (blockchain.startsWith('SOL')) {
      const isValid = address.length === 44 || address.length === 43;
      return { isValid };
    }

    return { isValid: false };
  }

  /**
   * Estimates fees for a Circle transaction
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
    if (!this.access_token) {
      throw new Error('No access token provided');
    }

    // Stub method - this will be implemented when the backend is ready
    console.log('Estimating transaction fee with params:', params);

    // Return mock fee estimates
    return {
      low: {
        amount: '0.000021',
        amountInUSD: '0.05',
      },
      medium: {
        amount: '0.000042',
        amountInUSD: '0.10',
      },
      high: {
        amount: '0.000084',
        amountInUSD: '0.20',
      },
    };
  }

  /**
   * Creates a Circle wallet transaction
   * @param params - Transaction parameters
   * @returns Promise with transaction creation result
   * @throws Error if the request fails
   */
  async createCircleTransaction(params: {
    wallet_id: string;
    destination_address: string;
    amounts: string[];
    fee_level: CircleTransactionFeeLevel;
    token_id?: string;
    ref_id?: string;
  }): Promise<CircleTransactionResponse> {
    if (!this.access_token) {
      throw new Error('No access token provided');
    }

    // Stub method - this will be implemented when the backend is ready
    console.log('Creating Circle transaction with params:', params);

    // Generate an idempotency key if needed
    // When the backend is ready, we'll use this code:
    // const request: CircleTransactionRequest = {
    //   ...params,
    //   idempotency_key: uuidv4(),
    // };
    // const response = await fetch(`${this.baseUrl}/circle/transactions`, {
    //   method: 'POST',
    //   headers: this.getHeaders(),
    //   body: JSON.stringify(request),
    // });
    // return await this.handleResponse<CircleTransactionResponse>(response);

    // Return a mock challenge ID
    return {
      challenge_id: uuidv4(),
      message: 'Transaction challenge created. Complete the challenge to execute the transaction.',
    };
  }
}
