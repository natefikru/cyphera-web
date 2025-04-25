import { CypheraAPI, UserRequestContext } from './api';
import type {
  AccountMessageResponse,
  AccountOnboardingRequest,
  AccountRequest,
  FullAccountResponse,
} from '@/types/api';

/**
 * Accounts API class for handling account-related API requests
 * Extends the base CypheraAPI class (STATELESS regarding user)
 */
export class AccountsAPI extends CypheraAPI {
  /**
   * Updates account information for an account
   * @param context - The user request context (token, IDs)
   * @param accountData - The account data to update
   * @returns Promise with the updated account response
   * @throws Error if the request fails
   */
  async updateAccount(
    context: UserRequestContext,
    accountData: Partial<AccountRequest>
  ): Promise<FullAccountResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/accounts/me`, {
        method: 'PUT',
        headers: this.getHeaders(context),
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
   * @param context - The user request context (token, IDs)
   * @returns Promise with the account response
   * @throws Error if the request fails
   */
  async getAccountDetails(context: UserRequestContext): Promise<FullAccountResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/accounts/me/details`, {
        method: 'GET',
        headers: this.getHeaders(context),
      });
      return await this.handleResponse<FullAccountResponse>(response);
    } catch (error) {
      console.error('Account info fetch failed:', error);
      throw error;
    }
  }

  /**
   * Onboards a new account
   * @param context - The user request context (token, IDs)
   * @param accountData - The account data to onboard
   * @returns Promise with the onboarded account response
   * @throws Error if the request fails
   */
  async onboardAccount(
    context: UserRequestContext,
    accountData: Partial<AccountOnboardingRequest>
  ): Promise<AccountMessageResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/accounts/me/onboard`, {
        method: 'POST',
        headers: this.getHeaders(context),
        body: JSON.stringify(accountData),
      });
      return await this.handleResponse<AccountMessageResponse>(response);
    } catch (error) {
      console.error('Account onboarding failed:', error);
      throw error;
    }
  }
}
