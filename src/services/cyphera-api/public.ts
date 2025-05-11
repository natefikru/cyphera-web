import type { PublicProductResponse } from '@/types/product';
import { CypheraAPI } from './api';
import type { AccountRequest, FullAccountResponse } from '@/types/account';

export class PublicAPI extends CypheraAPI {
  /**
   * Get a public product by ID
   * Uses the public API key.
   * @param productId - The ID of the product to get
   * @returns Promise<PublicProduct>
   * @throws Error if the API call fails
   */
  async getPublicProduct(productId: string): Promise<PublicProductResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/admin/public/products/${productId}`, {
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
   * @param accountData - The account creation data
   * @returns Promise<FullAccountResponse>
   * @throws Error if the API call fails
   */
  async signInOrRegister(accountData: AccountRequest): Promise<FullAccountResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/admin/accounts/signin`, {
        method: 'POST',
        headers: this.getPublicHeaders(),
        body: JSON.stringify(accountData),
      });
      return await this.handleResponse<FullAccountResponse>(response);
    } catch (error) {
      console.error('Account signin failed:', error);
      throw error;
    }
  }
}
