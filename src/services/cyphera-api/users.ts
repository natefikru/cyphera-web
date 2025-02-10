import { CypheraAPI } from './api';
import type { UserResponse } from '@/types/api';

/**
 * Users API class for handling user-related API requests
 * Extends the base CypheraAPI class
 */
export class UsersAPI extends CypheraAPI {
  /**
   * Gets user information by Supabase ID
   * @param supabaseId - The Supabase ID of the user
   * @returns Promise with the user response
   * @throws Error if the request fails
   */
  async getUserBySupabaseId(supabaseId: string): Promise<UserResponse> {
    if (!this.access_token) {
      throw new Error('No access token provided');
    }

    try {
      const response = await fetch(`${this.baseUrl}/users/supabase/${supabaseId}`, {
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
