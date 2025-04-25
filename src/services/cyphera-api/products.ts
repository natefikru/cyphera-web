import { CypheraAPI, UserRequestContext } from './api';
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
  page?: number;
}

/**
 * Publish product response
 */
interface PublishProductResponse {
  message: string;
  cyphera_product_id: string;
  cyphera_product_token_id: string;
}

/**
 * Products API class for handling product-related API requests
 * Extends the base CypheraAPI class (STATELESS regarding user)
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
   * @param context - The user request context (token, IDs)
   * @param params - Pagination parameters
   * @returns Promise with the products response and pagination metadata
   * @throws Error if the request fails
   */
  async getProducts(
    context: UserRequestContext,
    params?: ProductPaginationParams
  ): Promise<{
    products: Product[];
    hasMore: boolean;
    total: number;
  }> {
    const queryParams = new URLSearchParams();
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.page) queryParams.append('page', params.page.toString());
    const url = `${this.baseUrl}/products?${queryParams.toString()}`;

    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: this.getHeaders(context),
        cache: 'no-store',
      });
      const data = await this.handleResponse<PaginatedResponse<ProductResponse>>(response);
      if (data.object !== 'list') {
        throw new Error('Invalid response format from getProducts');
      }
      return {
        products: data.data.map(this.transformProductResponse),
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
   * @param context - The user request context (token, IDs)
   * @param productId - The ID of the product to fetch
   * @returns Promise with the product response
   * @throws Error if the request fails
   */
  async getProductById(context: UserRequestContext, productId: string): Promise<Product> {
    try {
      const response = await fetch(`${this.baseUrl}/products/${productId}`, {
        method: 'GET',
        headers: this.getHeaders(context),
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
   * @param context - The user request context (token, IDs)
   * @param productData - The product data to create
   * @returns Promise with the created product response
   * @throws Error if the request fails
   */
  async createProduct(context: UserRequestContext, productData: ProductRequest): Promise<Product> {
    if (!productData.wallet_id) {
      throw new Error('Wallet ID is required to create a product');
    }
    try {
      const response = await fetch(`${this.baseUrl}/products`, {
        method: 'POST',
        headers: this.getHeaders(context),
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
   * @param context - The user request context (token, IDs)
   * @param productId - The ID of the product to update
   * @param productData - The product data to update
   * @returns Promise with the updated product response
   * @throws Error if the request fails
   */
  async updateProduct(
    context: UserRequestContext,
    productId: string,
    productData: UpdateProductRequest
  ): Promise<Product> {
    try {
      const response = await fetch(`${this.baseUrl}/products/${productId}`, {
        method: 'PUT',
        headers: this.getHeaders(context),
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
   * @param context - The user request context (token, IDs)
   * @param productId - The ID of the product
   * @param networkId - The ID of the network
   * @param tokenId - The ID of the token
   * @param tokenData - The token data to update
   * @returns Promise with the updated product token response
   * @throws Error if the request fails
   */
  async updateProductToken(
    context: UserRequestContext,
    productId: string,
    networkId: string,
    tokenId: string,
    tokenData: UpdateProductTokenRequest
  ): Promise<ProductTokenResponse> {
    try {
      const response = await fetch(
        `${this.baseUrl}/products/${productId}/networks/${networkId}/tokens/${tokenId}`,
        {
          method: 'PUT',
          headers: this.getHeaders(context),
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
   * @param context - The user request context (token, IDs)
   * @param productId - The ID of the product to delete
   * @returns Promise<void>
   * @throws Error if the request fails
   */
  async deleteProduct(context: UserRequestContext, productId: string): Promise<void> {
    try {
      const response = await fetch(`${this.baseUrl}/products/${productId}`, {
        method: 'DELETE',
        headers: this.getHeaders(context),
      });
      await this.handleResponse<void>(response);
    } catch (error) {
      console.error('Product deletion failed:', error);
      throw error;
    }
  }

  /**
   * Gets a product token by ID
   * @param context - The user request context (token, IDs)
   * @param productId - The ID of the product
   * @param networkId - The ID of the network
   * @param tokenId - The ID of the token
   * @returns Promise with the product token response
   * @throws Error if the request fails
   */
  async getProductTokenById(
    context: UserRequestContext,
    productId: string,
    networkId: string,
    tokenId: string
  ): Promise<ProductTokenResponse> {
    try {
      const response = await fetch(
        `${this.baseUrl}/products/${productId}/networks/${networkId}/tokens/${tokenId}`,
        {
          method: 'GET',
          headers: this.getHeaders(context),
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
   * @param context - The user request context (token, IDs)
   * @param productId - The ID of the product
   * @param networkId - The ID of the network
   * @param tokenId - The ID of the token
   * @returns Promise<void>
   * @throws Error if the request fails
   */
  async deleteProductToken(
    context: UserRequestContext,
    productId: string,
    networkId: string,
    tokenId: string
  ): Promise<void> {
    try {
      const response = await fetch(
        `${this.baseUrl}/products/${productId}/networks/${networkId}/tokens/${tokenId}`,
        {
          method: 'DELETE',
          headers: this.getHeaders(context),
        }
      );
      await this.handleResponse<void>(response);
    } catch (error) {
      console.error('Product token deletion failed:', error);
      throw error;
    }
  }

  /**
   * Publishes a product
   * @param context - The user request context (token, IDs)
   * @param productId - The ID of the product to publish
   * @returns Promise with the published product response
   * @throws Error if the request fails
   */
  async publishProduct(
    context: UserRequestContext,
    productId: string
  ): Promise<PublishProductResponse[]> {
    try {
      const response = await fetch(`${this.baseUrl}/products/${productId}/publish`, {
        method: 'POST',
        headers: this.getHeaders(context),
      });
      return await this.handleResponse<PublishProductResponse[]>(response);
    } catch (error) {
      console.error('Product publish failed:', error);
      throw error;
    }
  }
}
