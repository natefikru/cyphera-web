import { CypheraAPI, UserRequestContext } from './api';
import type { UserResponse } from '@/types/user';

/**
 * Users API class for handling user-related API requests
 * Extends the base CypheraAPI class (STATELESS regarding user)
 */
export class UsersAPI extends CypheraAPI {
  /**
   * Gets user information by Web3Auth ID
   * @param context - The user request context (token, IDs)
   * @param web3authId - The Web3Auth ID of the user
   * @returns Promise with the user response
   * @throws Error if the request fails
   */
  async getUserByWeb3AuthId(
    context: UserRequestContext,
    web3authId: string
  ): Promise<UserResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/users/web3auth/${web3authId}`, {
        method: 'GET',
        headers: this.getHeaders(context),
      });
      return await this.handleResponse<UserResponse>(response);
    } catch (error) {
      console.error('User info fetch by Web3Auth ID failed:', error);
      throw error;
    }
  }
}
