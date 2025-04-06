import { CypheraAPI } from './api';
import type {
  WalletResponse,
  WalletListResponse,
  CreateWalletRequest,
  UpdateWalletRequest,
} from '@/types/api';

/**
 * Wallets API class for handling wallet-related API requests
 * Extends the base CypheraAPI class
 */
export class WalletsAPI extends CypheraAPI {
  /**
   * Gets all wallets for the authenticated account
   * including Circle wallets with their specific data
   * @returns Promise with an array of wallets
   * @throws Error if the request fails
   */
  async listWallets(): Promise<WalletResponse[]> {
    if (!this.access_token) {
      throw new Error('No access token provided');
    }

    try {
      // Get wallets with Circle data included
      const response = await fetch(`${this.baseUrl}/wallets?include_circle_data=true`, {
        method: 'GET',
        headers: this.getHeaders(),
        cache: 'no-store', // Disable caching as we want fresh data
      });

      const result = await this.handleResponse<WalletListResponse>(response);
      return result.data;
    } catch (error) {
      console.error('Wallets fetch failed:', error);
      throw error;
    }
  }

  /**
   * Gets a wallet by ID, including Circle wallet data if available
   * @param walletId - The ID of the wallet to retrieve
   * @returns Promise with the wallet response
   * @throws Error if the request fails
   */
  async getWallet(walletId: string): Promise<WalletResponse> {
    if (!this.access_token) {
      throw new Error('No access token provided');
    }

    try {
      const response = await fetch(`${this.baseUrl}/wallets/${walletId}?include_circle_data=true`, {
        method: 'GET',
        headers: this.getHeaders(),
      });

      return await this.handleResponse<WalletResponse>(response);
    } catch (error) {
      console.error('Wallet fetch failed:', error);
      throw error;
    }
  }

  /**
   * Creates a new wallet for the authenticated account
   * @param walletData - The wallet creation data
   * @returns Promise with the created wallet response
   * @throws Error if the request fails
   */
  async createWallet(walletData: CreateWalletRequest): Promise<WalletResponse> {
    if (!this.access_token) {
      throw new Error('No access token provided');
    }

    try {
      const response = await fetch(`${this.baseUrl}/wallets`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(walletData),
      });

      return await this.handleResponse<WalletResponse>(response);
    } catch (error) {
      console.error('Wallet creation failed:', error);
      throw error;
    }
  }

  /**
   * Updates a wallet by ID
   * @param walletId - The ID of the wallet to update
   * @param walletData - The wallet update data
   * @returns Promise with the updated wallet response
   * @throws Error if the request fails
   */
  async updateWallet(walletId: string, walletData: UpdateWalletRequest): Promise<WalletResponse> {
    if (!this.access_token) {
      throw new Error('No access token provided');
    }

    try {
      const response = await fetch(`${this.baseUrl}/wallets/${walletId}`, {
        method: 'PATCH',
        headers: this.getHeaders(),
        body: JSON.stringify(walletData),
      });

      return await this.handleResponse<WalletResponse>(response);
    } catch (error) {
      console.error('Wallet update failed:', error);
      throw error;
    }
  }

  /**
   * Deletes a wallet by ID
   * @param walletId - The ID of the wallet to delete
   * @returns Promise<void>
   * @throws Error if the request fails
   */
  async deleteWallet(walletId: string): Promise<void> {
    if (!this.access_token) {
      throw new Error('No access token provided');
    }

    try {
      const response = await fetch(`${this.baseUrl}/wallets/${walletId}`, {
        method: 'DELETE',
        headers: this.getHeaders(),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
      }
      // Don't try to parse the response for DELETE operations
    } catch (error) {
      console.error('Wallet deletion failed:', error);
      throw error;
    }
  }
}
