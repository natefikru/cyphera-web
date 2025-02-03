import { CypheraAPI } from './api';
import type { UserResponse } from '@/types/api';

/**
 * Users API class for handling user-related API requests
 * Extends the base CypheraAPI class
 */
export class UsersAPI extends CypheraAPI {
  /**
   * Gets user information by Auth0 ID
   * @param auth0Id - The Auth0 ID of the user
   * @returns Promise with the user response
   * @throws Error if the request fails
   */
  async getUserByAuth0Id(auth0Id: string): Promise<UserResponse> {
    if (!this.auth0_token) {
      throw new Error('No access token provided');
    }

    try {
      const response = await fetch(`${this.baseUrl}/users/auth0/${auth0Id}`, {
        method: 'GET',
        headers: this.getHeaders(),
      });

      return await this.handleResponse<UserResponse>(response);
    } catch (error) {
      console.error('User info fetch failed:', error);
      throw error;
    }
  }
}
