import { CypheraAPI, UserRequestContext } from './api';
import type { NetworkResponse } from '@/types/api';
/**
 * Networks API class for handling network-related API requests
 * Extends the base CypheraAPI class (STATELESS regarding user)
 */
export class NetworksAPI extends CypheraAPI {
  /**
   * Gets all networks with their associated tokens
   * @param context - The user request context (token, IDs)
   * @returns Promise with an array of networks and their tokens
   * @throws Error if the request fails
   */
  async getNetworksWithTokens(context: UserRequestContext): Promise<NetworkResponse[]> {
    try {
      const response = await fetch(`${this.baseUrl}/networks/tokens`, {
        method: 'GET',
        headers: this.getHeaders(context),
        cache: 'no-store',
      });

      const result = await this.handleResponse<{ data: NetworkResponse[] }>(response);
      return result.data;
    } catch (error) {
      console.error('Networks with tokens fetch failed:', error);
      throw error;
    }
  }
}
