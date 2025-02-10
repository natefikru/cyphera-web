import { CypheraAPI } from './api';
import type { NetworkResponse } from '@/types/api';
/**
 * Networks API class for handling network-related API requests
 * Extends the base CypheraAPI class
 */
export class NetworksAPI extends CypheraAPI {
  /**
   * Gets all networks with their associated tokens
   * @returns Promise with an array of networks and their tokens
   * @throws Error if the request fails
   */
  async getNetworksWithTokens(): Promise<NetworkResponse[]> {
    if (!this.access_token) {
      throw new Error('No access token provided');
    }

    try {
      const response = await fetch(`${this.baseUrl}/networks/tokens`, {
        method: 'GET',
        headers: this.getHeaders(),
        cache: 'no-store', // Disable caching as we want fresh data
      });

      const result = await this.handleResponse<{ data: NetworkResponse[] }>(response);
      return result.data;
    } catch (error) {
      console.error('Networks with tokens fetch failed:', error);
      throw error;
    }
  }
}
