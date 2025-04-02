import { CypheraAPI } from './api';
import type {
  SubscriptionDetails,
  SubscriptionPaginationParams,
  PaginatedSubscriptionResponse,
} from '@/types/api';

/**
 * Subscriptions API class for handling subscription-related API requests
 * Extends the base CypheraAPI class
 */
export class SubscriptionsAPI extends CypheraAPI {
  /**
   * Gets subscriptions for the current workspace with pagination
   * @param params - Pagination parameters (page and limit)
   * @returns Promise with the subscriptions response and pagination metadata
   * @throws Error if the request fails
   */
  async getSubscriptions(params?: SubscriptionPaginationParams): Promise<{
    subscriptions: SubscriptionDetails[];
    pagination: {
      currentPage: number;
      perPage: number;
      totalItems: number;
      totalPages: number;
    };
  }> {
    if (!this.access_token) {
      throw new Error('No access token provided');
    }

    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());

    try {
      const response = await fetch(`${this.baseUrl}/subscriptions?${queryParams.toString()}`, {
        method: 'GET',
        headers: this.getHeaders(),
        cache: 'no-store', // Disable caching as we want fresh data
      });

      const data = await this.handleResponse<PaginatedSubscriptionResponse>(response);

      return {
        subscriptions: data.data,
        pagination: {
          currentPage: data.pagination.current_page,
          perPage: data.pagination.per_page,
          totalItems: data.pagination.total_items,
          totalPages: data.pagination.total_pages,
        },
      };
    } catch (error) {
      console.error('Subscriptions fetch failed:', error);
      throw error;
    }
  }

  /**
   * Gets a single subscription by ID
   * @param subscriptionId - The ID of the subscription to fetch
   * @returns Promise with the subscription response
   * @throws Error if the request fails
   */
  async getSubscriptionById(subscriptionId: string): Promise<SubscriptionDetails> {
    if (!this.access_token) {
      throw new Error('No access token provided');
    }

    try {
      const response = await fetch(`${this.baseUrl}/subscriptions/${subscriptionId}`, {
        method: 'GET',
        headers: this.getHeaders(),
        cache: 'no-store',
      });

      return await this.handleResponse<SubscriptionDetails>(response);
    } catch (error) {
      console.error('Subscription fetch failed:', error);
      throw error;
    }
  }
}
