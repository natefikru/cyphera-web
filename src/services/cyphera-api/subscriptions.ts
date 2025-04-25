import { CypheraAPI, UserRequestContext } from './api';
import type {
  SubscriptionDetails,
  SubscriptionPaginationParams,
  PaginatedSubscriptionResponse,
} from '@/types/api';

/**
 * Subscriptions API class for handling subscription-related API requests
 * Extends the base CypheraAPI class (STATELESS regarding user)
 */
export class SubscriptionsAPI extends CypheraAPI {
  /**
   * Gets subscriptions for the current workspace with pagination
   * @param context - The user request context (token, IDs)
   * @param params - Pagination parameters (page and limit)
   * @returns Promise with the subscriptions response and pagination metadata
   * @throws Error if the request fails
   */
  async getSubscriptions(
    context: UserRequestContext,
    params?: SubscriptionPaginationParams
  ): Promise<{
    subscriptions: SubscriptionDetails[];
    pagination: {
      currentPage: number;
      perPage: number;
      totalItems: number;
      totalPages: number;
    };
  }> {
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    const url = `${this.baseUrl}/subscriptions?${queryParams.toString()}`;

    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: this.getHeaders(context),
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
   * @param context - The user request context (token, IDs)
   * @param subscriptionId - The ID of the subscription to fetch
   * @returns Promise with the subscription response
   * @throws Error if the request fails
   */
  async getSubscriptionById(
    context: UserRequestContext,
    subscriptionId: string
  ): Promise<SubscriptionDetails> {
    try {
      const response = await fetch(`${this.baseUrl}/subscriptions/${subscriptionId}`, {
        method: 'GET',
        headers: this.getHeaders(context),
        cache: 'no-store',
      });
      return await this.handleResponse<SubscriptionDetails>(response);
    } catch (error) {
      console.error('Subscription fetch failed:', error);
      throw error;
    }
  }
}
