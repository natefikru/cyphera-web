import type { PublicProductResponse } from '@/types/product';
import { CypheraAPI } from './api';
import type { AccountAccessResponse, AccountRequest } from '@/types/account';
import type { CustomerSignInRequest, CustomerSignInResponse } from '@/types/customer';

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

  /**
   * Customer signin/register endpoint for Web3Auth integration
   * @param customerData - The customer signin data
   * @param workspaceId - Optional workspace ID to associate the customer with
   * @returns Promise<CustomerSignInResponse>
   * @throws Error if the API call fails
   */
  async customerSignInOrRegister(
    customerData: CustomerSignInRequest, 
    workspaceId?: string
  ): Promise<CustomerSignInResponse> {
    try {
      // Log customer data being sent to backend
      console.log('🚀 Sending customer signin data to backend:', {
        email: customerData.email,
        name: customerData.name,
        web3auth_id: customerData.metadata.web3auth_id,
        wallet_address: customerData.wallet_data?.wallet_address,
        network_type: customerData.wallet_data?.network_type,
      });

      const headers = this.getPublicHeaders();
      
      // Add workspace ID header if provided
      if (workspaceId) {
        headers['X-Workspace-ID'] = workspaceId;
      }

      const response = await fetch(`${this.baseUrl}/admin/customers/signin`, {
        method: 'POST',
        headers,
        body: JSON.stringify(customerData),
      });
      
      return await this.handleResponse<CustomerSignInResponse>(response);
    } catch (error) {
      console.error('Customer signin failed:', error);
      throw error;
    }
  }
}
