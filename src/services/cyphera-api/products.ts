import { CypheraAPI } from './api';
import type {
  Product,
  ProductRequest,
  ProductResponse,
  PaginatedResponse,
  UpdateProductRequest,
  UpdateProductTokenRequest,
  ProductTokenResponse,
} from '@/types/api';
import { ProductType, IntervalType } from '@/lib/constants/products';

/**
 * Pagination parameters for product list requests
 */
interface ProductPaginationParams {
  limit?: number;
  offset?: number;
}

/**
 * Publish product response
 */
interface PublishProductResponse {
  message: string;
  cyphera_product_id: string;
  cyphera_product_token_id: string;
  actalink_payment_link_id: string;
  actalink_subscription_id: string;
}

/**
 * Products API class for handling product-related API requests
 * Extends the base CypheraAPI class
 */
export class ProductsAPI extends CypheraAPI {
  /**
   * Transform a ProductResponse into a Product with UI-specific fields
   */
  private transformProductResponse(data: ProductResponse): Product {
    return {
      ...data,
      price: data.price_in_pennies / 100,
      product_type: data.product_type as ProductType,
      interval_type: data.interval_type as IntervalType | undefined,
      wallet_id: data.wallet_id,
    };
  }

  /**
   * Gets products for the current workspace with pagination
   * @param params - Pagination parameters (limit and offset)
   * @returns Promise with the products response and pagination metadata
   * @throws Error if the request fails
   */
  async getProducts(params?: ProductPaginationParams): Promise<{
    products: Product[];
    hasMore: boolean;
    total: number;
  }> {
    if (!this.access_token) {
      throw new Error('No access token provided');
    }

    const queryParams = new URLSearchParams();
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.offset) queryParams.append('offset', params.offset.toString());

    try {
      const response = await fetch(`${this.baseUrl}/products?${queryParams.toString()}`, {
        method: 'GET',
        headers: this.getHeaders(),
        cache: 'no-store', // Disable caching as we want fresh data
      });

      const data = await this.handleResponse<PaginatedResponse<ProductResponse>>(response);

      // Verify the response matches the expected structure
      if (data.object !== 'list') {
        throw new Error('Invalid response format');
      }

      return {
        products: data.data.map((product) => this.transformProductResponse(product)),
        hasMore: data.has_more,
        total: data.total,
      };
    } catch (error) {
      console.error('Products fetch failed:', error);
      throw error;
    }
  }

  /**
   * Gets a single product by ID
   * @param productId - The ID of the product to fetch
   * @returns Promise with the product response
   * @throws Error if the request fails
   */
  async getProductById(productId: string): Promise<Product> {
    if (!this.access_token) {
      throw new Error('No access token provided');
    }

    try {
      const response = await fetch(`${this.baseUrl}/products/${productId}`, {
        method: 'GET',
        headers: this.getHeaders(),
        cache: 'no-store',
      });

      const data = await this.handleResponse<ProductResponse>(response);
      return this.transformProductResponse(data);
    } catch (error) {
      console.error('Product fetch failed:', error);
      throw error;
    }
  }

  /**
   * Creates a new product
   * @param productData - The product data to create
   * @returns Promise with the created product response
   * @throws Error if the request fails
   */
  async createProduct(productData: ProductRequest): Promise<Product> {
    if (!this.access_token) {
      throw new Error('No access token provided');
    }

    if (!productData.wallet_id) {
      throw new Error('Wallet ID is required');
    }

    try {
      const response = await fetch(`${this.baseUrl}/products`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(productData),
      });

      const data = await this.handleResponse<ProductResponse>(response);
      return this.transformProductResponse(data);
    } catch (error) {
      console.error('Product creation failed:', error);
      throw error;
    }
  }

  /**
   * Updates a product
   * @param productId - The ID of the product to update
   * @param productData - The product data to update
   * @returns Promise with the updated product response
   * @throws Error if the request fails
   */
  async updateProduct(productId: string, productData: UpdateProductRequest): Promise<Product> {
    if (!this.access_token) {
      throw new Error('No access token provided');
    }

    try {
      const response = await fetch(`${this.baseUrl}/products/${productId}`, {
        method: 'PUT',
        headers: this.getHeaders(),
        body: JSON.stringify(productData),
      });

      const data = await this.handleResponse<ProductResponse>(response);
      return this.transformProductResponse(data);
    } catch (error) {
      console.error('Product update failed:', error);
      throw error;
    }
  }

  /**
   * Updates a product token
   * @param productId - The ID of the product
   * @param networkId - The ID of the network
   * @param tokenId - The ID of the token
   * @param tokenData - The token data to update
   * @returns Promise with the updated product token response
   * @throws Error if the request fails
   */
  async updateProductToken(
    productId: string,
    networkId: string,
    tokenId: string,
    tokenData: UpdateProductTokenRequest
  ): Promise<ProductTokenResponse> {
    if (!this.access_token) {
      throw new Error('No access token provided');
    }

    try {
      const response = await fetch(
        `${this.baseUrl}/products/${productId}/networks/${networkId}/tokens/${tokenId}`,
        {
          method: 'PUT',
          headers: this.getHeaders(),
          body: JSON.stringify(tokenData),
        }
      );

      return await this.handleResponse<ProductTokenResponse>(response);
    } catch (error) {
      console.error('Product token update failed:', error);
      throw error;
    }
  }

  /**
   * Deletes a product
   * @param productId - The ID of the product to delete
   * @returns Promise<void>
   * @throws Error if the request fails
   */
  async deleteProduct(productId: string): Promise<void> {
    if (!this.access_token) {
      throw new Error('No access token provided');
    }

    try {
      const response = await fetch(`${this.baseUrl}/products/${productId}`, {
        method: 'DELETE',
        headers: this.getHeaders(),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
      }
      // Don't try to parse the response for DELETE operations
    } catch (error) {
      console.error('Product deletion failed:', error);
      throw error;
    }
  }

  /**
   * Gets a product token by ID
   * @param productId - The ID of the product
   * @param networkId - The ID of the network
   * @param tokenId - The ID of the token
   * @returns Promise with the product token response
   * @throws Error if the request fails
   */
  async getProductTokenById(
    productId: string,
    networkId: string,
    tokenId: string
  ): Promise<ProductTokenResponse> {
    if (!this.access_token) {
      throw new Error('No access token provided');
    }

    try {
      const response = await fetch(
        `${this.baseUrl}/products/${productId}/networks/${networkId}/tokens/${tokenId}`,
        {
          method: 'GET',
          headers: this.getHeaders(),
          cache: 'no-store',
        }
      );

      return await this.handleResponse<ProductTokenResponse>(response);
    } catch (error) {
      console.error('Product token fetch failed:', error);
      throw error;
    }
  }

  /**
   * Deletes a product token
   * @param productId - The ID of the product
   * @param networkId - The ID of the network
   * @param tokenId - The ID of the token
   * @returns Promise<void>
   * @throws Error if the request fails
   */
  async deleteProductToken(productId: string, networkId: string, tokenId: string): Promise<void> {
    if (!this.access_token) {
      throw new Error('No access token provided');
    }

    try {
      const response = await fetch(
        `${this.baseUrl}/products/${productId}/networks/${networkId}/tokens/${tokenId}`,
        {
          method: 'DELETE',
          headers: this.getHeaders(),
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
      }
      // Don't try to parse the response for DELETE operations
    } catch (error) {
      console.error('Product token deletion failed:', error);
      throw error;
    }
  }

  /**
   * Publishes a product
   * @param productId - The ID of the product to publish
   * @returns Promise with the published product response
   * @throws Error if the request fails
   */

  async publishProduct(productId: string): Promise<PublishProductResponse[]> {
    if (!this.access_token) {
      throw new Error('No access token provided');
    }
    console.log('URI', `${this.baseUrl}/products/${productId}/publish`);

    try {
      const response = await fetch(`${this.baseUrl}/products/${productId}/publish`, {
        method: 'POST',
        headers: this.getHeaders(),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
      }

      return await this.handleResponse<PublishProductResponse[]>(response);
      // Don't try to parse the response for DELETE operations
    } catch (error) {
      console.error('Product token deletion failed:', error);
      throw error;
    }
  }
}
