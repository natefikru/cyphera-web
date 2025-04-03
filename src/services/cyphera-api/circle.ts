import { CypheraAPI } from './api';
import { CircleWalletResponse } from '@/types/api';

interface CircleUserResponse {
  id: string;
  accountId: string;
  token: string;
  encryptionKey: string;
  createdAt: number;
}

interface CircleWalletBalance {
  walletId: string;
  address: string;
  balance: string;
  tokenSymbol: string;
  updatedAt: number;
}

/**
 * CircleAPI handles interaction with our Go backend for Circle wallet data operations
 * This class is ONLY for retrieving and storing Circle wallet data in our backend.
 * All direct Circle SDK interactions should happen client-side.
 *
 * The flow is:
 * 1. User interacts with Circle SDK in the browser
 * 2. Frontend sends results to our Go backend for storage
 * 3. This API is used to retrieve that stored data later
 */
export class CircleAPI extends CypheraAPI {
  /**
   * Store Circle user data in our backend
   * This should be called after the user has completed the PIN setup with the Circle SDK
   *
   * @param token - User token from Circle
   * @param encryptionKey - Encryption key from Circle
   * @returns The registered Circle user data
   */
  async registerCircleUser(token: string, encryptionKey: string): Promise<CircleUserResponse> {
    const url = `${this.baseUrl}/circle-users`;
    const response = await fetch(url, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ token, encryptionKey }),
    });

    return this.handleResponse<CircleUserResponse>(response);
  }

  /**
   * Get Circle wallets for the account from our database
   * @returns List of stored Circle wallets
   */
  async getCircleWallets(): Promise<CircleWalletResponse[]> {
    const url = `${this.baseUrl}/wallets?wallet_type=circle_wallet`;
    const response = await fetch(url, {
      method: 'GET',
      headers: this.getHeaders(),
    });

    const data = await this.handleResponse<{ data: CircleWalletResponse[] }>(response);
    return data.data;
  }

  /**
   * Get cached balance for a Circle wallet from our backend
   * @param walletId - Wallet ID
   * @returns Wallet balance information
   */
  async getWalletBalance(walletId: string): Promise<CircleWalletBalance> {
    const url = `${this.baseUrl}/wallets/${walletId}/balance`;
    const response = await fetch(url, {
      method: 'GET',
      headers: this.getHeaders(),
    });

    return this.handleResponse<CircleWalletBalance>(response);
  }

  /**
   * Get Circle user by ID from our backend
   * @param userId - Circle user ID
   * @returns The Circle user data
   */
  async getCircleUserById(userId: string): Promise<CircleUserResponse> {
    const url = `${this.baseUrl}/circle-users/${userId}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: this.getHeaders(),
    });

    return this.handleResponse<CircleUserResponse>(response);
  }
}
