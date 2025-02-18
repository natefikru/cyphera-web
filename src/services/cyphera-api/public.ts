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
  };
  price: number;
  currency: string;
  interval?: string;
  interval_count?: number;
}

interface PublicProduct {
  id: string;
  name: string;
  description?: string;
  product_type: ProductType;
  interval?: string;
  interval_count?: number;
  price: number;
  image_url?: string;
  merchant_paid_gas: boolean;
  wallet_address: string;
  paymentOptions: PaymentOption[];
}

export interface ActaLinkAuthRequest {
  address: string;
  message: string;
  signature: string;
  nonce: string;
}

export interface ActaLinkAuthResponse {
  message: string;
  cookie: string;
}

export interface ActaLinkSubscriptionRequest {
  title: string;
  token: string;
  plan: {
    name: string;
    frequency: string;
    volume: number;
    price: number;
  };
  receiver: {
    address: string;
    networkId: number; // chainId
  };
  trialDays?: number;
}

export interface ActaLinkSubscriptionResponse {
  message: string;
}

export class PublicAPI extends CypheraAPI {
  /**
   * Get a public product by ID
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
      console.error('Product fetch failed:', error);
      throw error;
    }
  }

  /**
   * Creates a new account in the Cyphera system, requires system admin access
   * @param accountData - The account creation data
   * @returns Promise<FullAccountResponse>
   * @throws Error if the API call fails
   */
  async signInOrRegister(accountData: AccountRequest): Promise<FullAccountResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/admin/accounts/signin`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': this.apiKey,
        },
        body: JSON.stringify(accountData),
      });

      const data = await this.handleResponse<FullAccountResponse>(response);

      return data;
    } catch (error) {
      console.error('Account signin failed:', error);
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
          },
          price: data.price_in_pennies / 100,
          currency: 'USD', // Assuming USD for now
          interval: data.interval_type,
          interval_count: data.term_length,
        })) || [],
    };
  }

  /**
   * Fetches a nonce from ActaLink for SIWE authentication
   * @returns Promise<string> The nonce string
   * @throws Error if the API call fails
   */
  async getActaLinkNonce(): Promise<string> {
    try {
      const response = await fetch(`${this.baseUrl}/actalink/nonce`, {
        method: 'GET',
        headers: this.getPublicHeaders(),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data.nonce;
    } catch (error) {
      console.error('Failed to fetch ActaLink nonce:', error);
      throw error;
    }
  }

  /**
   * Checks if a user exists in ActaLink
   * @param address - The Ethereum address to check
   * @returns Promise<boolean> Whether the user exists
   * @throws Error if the API call fails
   */
  async checkActaLinkUserExists(address: string): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/actalink/isuseravailable?address=${address}`, {
        method: 'GET',
        headers: this.getPublicHeaders(),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data.exists;
    } catch (error) {
      console.error('Failed to check user existence:', error);
      throw error;
    }
  }

  /**
   * Authenticates a user with ActaLink (login or register)
   * @param data - The authentication request data
   * @param isLogin - Whether this is a login or register request
   * @returns Promise<ActaLinkAuthResponse> The authentication response
   * @throws Error if the API call fails
   */
  async authenticateWithActaLink(
    data: ActaLinkAuthRequest,
    isLogin: boolean
  ): Promise<ActaLinkAuthResponse> {
    try {
      const endpoint = isLogin ? 'login' : 'register';
      const response = await fetch(`${this.baseUrl}/actalink/${endpoint}`, {
        method: 'POST',
        headers: this.getPublicHeaders(),
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return response.json();
    } catch (error) {
      console.error('Failed to authenticate with ActaLink:', error);
      throw error;
    }
  }

  /**
   * Creates a new subscription with ActaLink
   * @param data - The subscription request data
   * @returns Promise<ActaLinkSubscriptionResponse> The subscription response
   * @throws Error if the API call fails
   */
  async createSubscriptionWithActaLink(
    data: ActaLinkSubscriptionRequest,
    cookie: string
  ): Promise<ActaLinkSubscriptionResponse> {
    const headers = this.getPublicHeaders();
    headers['Cookie'] = cookie;
    try {
      const response = await fetch(`${this.baseUrl}/actalink/subscriptions`, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return response.json();
    } catch (error) {
      console.error('Failed to create subscription with ActaLink:', error);
      throw error;
    }
  }
}
