import { AccountRequest, FullAccountResponse, UserResponse } from '@/types/api';
import { Session } from '@auth0/nextjs-auth0';

/**
 * Service class for handling API calls to the Cyphera backend
 */
export class CypheraAPI {
  private baseUrl: string;
  private apiKey: string;
  private auth0_token?: string;
  private account_id?: string;
  private workspace_id?: string;
  private user_id?: string;

  constructor() {
    // Ensure the base URL ends with /api/v1
    const baseUrl = process.env.CYPHERA_API_BASE_URL || 'http://localhost:8000';
    this.baseUrl = baseUrl.endsWith('/api/v1') ? baseUrl : `${baseUrl}/api/v1`;
    this.apiKey = process.env.CYPHERA_API_KEY || '';
  }

  /**
   * Returns the headers needed for API requests
   */
  getHeaders(): Record<string, string> {
    return {
      'X-Account-ID': this.account_id || '',
      'X-Workspace-ID': this.workspace_id || '',
      'X-User-ID': this.user_id || '',
      Authorization: `Bearer ${this.auth0_token}`,
      'Content-Type': 'application/json',
    };
  }

  /**
   * Sets the request data from the session
   */
  setRequestData(session: Session) {
    this.account_id = session.user?.account_id || '';
    this.workspace_id = session.user?.workspace_id || '';
    this.user_id = session.user?.user_id || '';
    this.auth0_token = session.idToken || '';
  }

  /**
   * Creates a new account in the Cyphera system, requires system admin access
   * @param accountData - The account creation data
   * @returns Promise<FullAccountResponse>
   * @throws Error if the API call fails
   */
  async signIn(accountData: AccountRequest): Promise<FullAccountResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/admin/accounts/signin`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': this.apiKey,
        },
        body: JSON.stringify(accountData),
      });

      const text = await response.text();

      try {
        const data = JSON.parse(text);

        if (!response.ok) {
          console.error('API Error Response:', data);
          throw new Error(data.error || `HTTP error! status: ${response.status}`);
        }

        return data;
      } catch (parseError) {
        console.error('Failed to parse API response:', text, parseError);
        throw new Error(`Invalid API response: ${text}`);
      }
    } catch (error) {
      console.error('Account creation failed:', error);
      throw error;
    }
  }

  /**
   * Updates account information for an account
   * @param accountData - The account data to update
   * @returns Promise with the updated account response
   * @throws Error if the request fails
   */
  async updateAccount(accountData: Partial<AccountRequest>): Promise<FullAccountResponse> {
    if (!this.auth0_token) {
      throw new Error('No access token provided');
    }

    const headers = this.getHeaders();

    try {
      const response = await fetch(`${this.baseUrl}/accounts/me`, {
        method: 'PUT',
        headers: headers,
        body: JSON.stringify(accountData),
      });

      const text = await response.text();
      try {
        const data = JSON.parse(text);
        if (!response.ok) {
          console.error('API Error Response:', data);
          throw new Error(data.error || 'Failed to update company information');
        }
        return data;
      } catch (parseError) {
        console.error('Failed to parse API response:', text, parseError);
        throw new Error(`Invalid API response: ${text}`);
      }
    } catch (error) {
      console.error('Company info update failed:', error);
      throw error;
    }
  }

  /**
   * Gets the current account information
   * @returns Promise with the account response
   * @throws Error if the request fails
   */
  async getAccount(): Promise<FullAccountResponse> {
    if (!this.auth0_token) {
      throw new Error('No access token provided');
    }

    const headers = this.getHeaders();

    try {
      const response = await fetch(`${this.baseUrl}/accounts/me`, {
        method: 'GET',
        headers: headers,
      });

      const text = await response.text();
      try {
        const data = JSON.parse(text);
        if (!response.ok) {
          console.error('API Error Response:', data);
          throw new Error(data.error || 'Failed to get account information');
        }
        return data;
      } catch (parseError) {
        console.error('Failed to parse API response:', text, parseError);
        throw new Error(`Invalid API response: ${text}`);
      }
    } catch (error) {
      console.error('Account info fetch failed:', error);
      throw error;
    }
  }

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

    const headers = this.getHeaders();

    try {
      const response = await fetch(`${this.baseUrl}/users/auth0/${auth0Id}`, {
        method: 'GET',
        headers: headers,
      });

      const text = await response.text();
      try {
        const data = JSON.parse(text);
        if (!response.ok) {
          console.error('API Error Response:', data);
          throw new Error(data.error || 'Failed to get user information');
        }
        return data;
      } catch (parseError) {
        console.error('Failed to parse API response:', text, parseError);
        throw new Error(`Invalid API response: ${text}`);
      }
    } catch (error) {
      console.error('User info fetch failed:', error);
      throw error;
    }
  }
}
