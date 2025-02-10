import { CypheraAPI } from './api';
import type { AccountRequest, FullAccountResponse } from '@/types/api';

/**
 * Accounts API class for handling account-related API requests
 * Extends the base CypheraAPI class
 */
export class AccountsAPI extends CypheraAPI {
  /**
   * Creates a new account in the Cyphera system, requires system admin access
   * @param accountData - The account creation data
   * @returns Promise<FullAccountResponse>
   * @throws Error if the API call fails
   */
  async signIn(accountData: AccountRequest): Promise<FullAccountResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/admin/accounts/signin`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': this.apiKey,
        },
        body: JSON.stringify(accountData),
      });

      return await this.handleResponse<FullAccountResponse>(response);
    } catch (error) {
      console.error('Account creation failed:', error);
      throw error;
    }
  }

  /**
   * Updates account information for an account
   * @param accountData - The account data to update
   * @returns Promise with the updated account response
   * @throws Error if the request fails
   */
  async updateAccount(accountData: Partial<AccountRequest>): Promise<FullAccountResponse> {
    if (!this.access_token) {
      throw new Error('No access token provided');
    }

    try {
      const response = await fetch(`${this.baseUrl}/accounts/me`, {
        method: 'PUT',
        headers: this.getHeaders(),
        body: JSON.stringify(accountData),
      });

      return await this.handleResponse<FullAccountResponse>(response);
    } catch (error) {
      console.error('Account update failed:', error);
      throw error;
    }
  }

  /**
   * Gets the current account information
   * @returns Promise with the account response
   * @throws Error if the request fails
   */
  async getAccountDetails(): Promise<FullAccountResponse> {
    if (!this.access_token) {
      throw new Error('No access token provided');
    }

    try {
      const response = await fetch(`${this.baseUrl}/accounts/me/details`, {
        method: 'GET',
        headers: this.getHeaders(),
      });

      return await this.handleResponse<FullAccountResponse>(response);
    } catch (error) {
      console.error('Account info fetch failed:', error);
      throw error;
    }
  }
}
