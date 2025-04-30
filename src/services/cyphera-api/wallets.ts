import { CypheraAPI, UserRequestContext } from './api';
import type {
  WalletResponse,
  WalletListResponse,
  CreateWalletRequest,
  UpdateWalletRequest,
} from '@/types/api';

/**
 * Wallets API class for handling wallet-related API requests
 * Extends the base CypheraAPI class (STATELESS regarding user)
 */
export class WalletsAPI extends CypheraAPI {
  /**
   * Gets all wallets for the authenticated account
   * including Circle wallets with their specific data
   * @param context - The user request context (token, IDs)
   * @returns Promise with an array of wallets
   * @throws Error if the request fails
   */
  async listWallets(context: UserRequestContext): Promise<WalletResponse[]> {
    try {
      const response = await fetch(`${this.baseUrl}/wallets?include_circle_data=true`, {
        method: 'GET',
        headers: this.getHeaders(context),
        cache: 'no-store',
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
   * @param context - The user request context (token, IDs)
   * @param walletId - The ID of the wallet to retrieve
   * @returns Promise with the wallet response
   * @throws Error if the request fails
   */
  async getWallet(context: UserRequestContext, walletId: string): Promise<WalletResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/wallets/${walletId}?include_circle_data=true`, {
        method: 'GET',
        headers: this.getHeaders(context),
      });
      return await this.handleResponse<WalletResponse>(response);
    } catch (error) {
      console.error('Wallet fetch failed:', error);
      throw error;
    }
  }

  /**
   * Creates a new wallet for the authenticated account
   * @param context - The user request context (token, IDs)
   * @param walletData - The wallet creation data
   * @returns Promise with the created wallet response
   * @throws Error if the request fails
   */
  async createWallet(
    context: UserRequestContext,
    walletData: CreateWalletRequest
  ): Promise<WalletResponse> {
    try {
      const workspaceId = context.workspace_id;
      if (!workspaceId) {
        throw new Error('Workspace ID is required');
      }
      const response = await fetch(`${this.baseUrl}/wallets/${workspaceId}`, {
        method: 'POST',
        headers: this.getHeaders(context),
        body: JSON.stringify({ ...walletData, workspace_id: workspaceId }),
      });
      return await this.handleResponse<WalletResponse>(response);
    } catch (error) {
      console.error('Wallet creation failed:', error);
      throw error;
    }
  }

  /**
   * Updates a wallet by ID
   * @param context - The user request context (token, IDs)
   * @param walletId - The ID of the wallet to update
   * @param walletData - The wallet update data
   * @returns Promise with the updated wallet response
   * @throws Error if the request fails
   */
  async updateWallet(
    context: UserRequestContext,
    walletId: string,
    walletData: UpdateWalletRequest
  ): Promise<WalletResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/wallets/${walletId}`, {
        method: 'PATCH',
        headers: this.getHeaders(context),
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
   * @param context - The user request context (token, IDs)
   * @param walletId - The ID of the wallet to delete
   * @returns Promise<void>
   * @throws Error if the request fails
   */
  async deleteWallet(context: UserRequestContext, walletId: string): Promise<void> {
    try {
      const response = await fetch(`${this.baseUrl}/wallets/${walletId}`, {
        method: 'DELETE',
        headers: this.getHeaders(context),
      });
      await this.handleResponse<void>(response);
    } catch (error) {
      console.error('Wallet deletion failed:', error);
      throw error;
    }
  }
}
