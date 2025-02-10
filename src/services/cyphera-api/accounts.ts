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
      console.log({
        type: 'account-signin-attempt',
        timestamp: new Date().toISOString(),
        metadata: {
          email: accountData.metadata?.email,
          ownerSupabaseId: accountData.metadata?.ownerSupabaseId,
        },
      });

      const response = await fetch(`${this.baseUrl}/admin/accounts/signin`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': this.apiKey,
        },
        body: JSON.stringify(accountData),
      });

      const data = await this.handleResponse<FullAccountResponse>(response);

      console.log({
        type: 'account-signin-success',
        timestamp: new Date().toISOString(),
        metadata: {
          email: accountData.metadata?.email,
          ownerSupabaseId: accountData.metadata?.ownerSupabaseId,
          accountId: data.account.id,
          userId: data.user.id,
          workspaceId: data.workspaces[0]?.id,
        },
      });

      return data;
    } catch (error) {
      console.error({
        type: 'account-signin-error',
        timestamp: new Date().toISOString(),
        metadata: {
          email: accountData.metadata?.email,
          ownerSupabaseId: accountData.metadata?.ownerSupabaseId,
        },
        error: {
          message: error instanceof Error ? error.message : 'Unknown error occurred',
          stack: error instanceof Error ? error.stack : undefined,
          name: error instanceof Error ? error.name : undefined,
        },
      });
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
