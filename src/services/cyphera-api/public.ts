import type { PublicProductResponse } from '@/types/api';
import { ProductType } from '@/lib/constants/products';
import { CypheraAPI } from './api';
import type { AccountRequest, FullAccountResponse } from '@/types/api';

interface PaymentOption {
  id: string;
  network: {
    id: string;
    name: string;
    chainId: number;
  };
  token: {
    id: string;
    address: string;
    symbol: string;
    name: string;
    image_url: string;
    decimals: number;
  };
  price: number;
  currency: string;
  interval?: string;
  interval_count?: number;
}

export interface PublicProduct {
  id: string;
  name: string;
  description?: string;
  product_type: ProductType;
  interval?: string;
  interval_count?: number;
  currency: string;
  price: number; // in dollars (USD)
  image_url?: string;
  merchant_paid_gas: boolean;
  wallet_address: string;
  paymentOptions: PaymentOption[];
}

export class PublicAPI extends CypheraAPI {
  /**
   * Get a public product by ID
   * Uses the public API key.
   * @param productId - The ID of the product to get
   * @returns Promise<PublicProduct>
   * @throws Error if the API call fails
   */
  async getPublicProduct(productId: string): Promise<PublicProduct> {
    try {
      const response = await fetch(`${this.baseUrl}/admin/public/products/${productId}`, {
        method: 'GET',
        headers: this.getPublicHeaders(),
        cache: 'no-store',
      });
      const data = await this.handleResponse<PublicProductResponse>(response);
      return this.transformPublicProductResponse(data);
    } catch (error) {
      console.error('Public product fetch failed:', error);
      throw error;
    }
  }

  private transformPublicProductResponse(data: PublicProductResponse): PublicProduct {
    return {
      id: data.product_id,
      name: data.name,
      description: data.description,
      product_type: data.product_type as ProductType,
      interval: data.interval_type,
      interval_count: data.term_length,
      price: data.price_in_pennies / 100, // Convert pennies to dollars
      image_url: data.image_url,
      merchant_paid_gas: data.merchant_paid_gas,
      wallet_address: data.wallet_address,
      currency: data.currency,
      paymentOptions:
        data.product_tokens?.map((token) => ({
          id: token.product_token_id,
          network: {
            id: token.network_id,
            name: token.network_name,
            chainId: parseInt(token.network_chain_id, 10),
          },
          token: {
            id: token.token_id,
            address: token.token_address,
            symbol: token.token_symbol,
            name: token.token_name,
            image_url: token.token_image_url,
            decimals: token.token_decimals,
          },
          price: data.price_in_pennies / 100,
          currency: 'USD', // Assuming USD for now
          interval: data.interval_type,
          interval_count: data.term_length,
        })) || [],
    };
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
