import type { PublicProductResponse } from '@/types/product';
import { CypheraAPI } from './api';
import type { AccountAccessResponse, AccountRequest } from '@/types/account';

export class PublicAPI extends CypheraAPI {
  /**
   * Get a public product by Price ID
   * Uses the public API key.
   * @param priceId - The ID of the price to get
   * @returns Promise<PublicProductResponse>
   * @throws Error if the API call fails
   */
  async getPublicProductByPriceId(priceId: string): Promise<PublicProductResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/admin/public/prices/${priceId}`, {
        method: 'GET',
        headers: this.getPublicHeaders(),
        cache: 'no-store',
      });
      const data = await this.handleResponse<PublicProductResponse>(response);
      return data;
    } catch (error) {
      console.error('Public product fetch failed:', error);
      throw error;
    }
  }

  /**
   * Creates/registers an account in the Cyphera system.
   * Requires system admin API Key access.
   * @param accountData - The account creation data (including optional wallet data)
   * @returns Promise<AccountAccessResponse>
   * @throws Error if the API call fails
   */
  async signInOrRegister(accountData: AccountRequest): Promise<AccountAccessResponse> {
    try {
      // Log wallet data being sent to backend if present
      if (accountData.wallet_data) {
        console.log('🚀 Sending Web3Auth wallet data to backend:', {
          wallet_type: accountData.wallet_data.wallet_type,
          wallet_address: accountData.wallet_data.wallet_address,
          network_id: accountData.wallet_data.network_id,
          nickname: accountData.wallet_data.nickname,
        });
      }

      const response = await fetch(`${this.baseUrl}/admin/accounts/signin`, {
        method: 'POST',
        headers: this.getPublicHeaders(),
        body: JSON.stringify(accountData),
      });
      return await this.handleResponse<AccountAccessResponse>(response);
    } catch (error) {
      console.error('Account signin failed:', error);
      throw error;
    }
  }
}
