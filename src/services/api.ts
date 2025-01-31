import { AccountResponse, CreateAccountRequest, InitializeAccountResponse } from '@/types/api';

/**
 * Service class for handling API calls to the Cyphera backend
 */
export class CypheraAPI {
  private baseUrl: string;
  private apiKey: string;
  private accessToken?: string;
  private accountId?: string;

  constructor() {
    // Ensure the base URL ends with /api/v1
    const baseUrl = process.env.CYPHERA_API_BASE_URL || 'http://localhost:8000';
    this.baseUrl = baseUrl.endsWith('/api/v1') ? baseUrl : `${baseUrl}/api/v1`;
    this.apiKey = process.env.CYPHERA_API_KEY || '';
  }

  /**
   * Sets the access token for authenticated requests
   * @param token - The JWT access token
   */
  setAccessToken(token: string) {
    this.accessToken = token;
  }

  /**
   * Sets the account ID for authenticated requests
   * @param accountId - The Cyphera account ID
   */
  setAccountId(accountId: string) {
    this.accountId = accountId;
  }

  /**
   * Makes an authenticated GET request to the API
   * @param path - The API endpoint path (e.g., '/users/123')
   * @param accessToken - Optional access token (if not set in state)
   * @param accountId - Optional account ID (if not set in state)
   * @returns Promise with the JSON response
   * @throws Error if the request fails
   */
  async get<T>(path: string, accessToken?: string, accountId?: string): Promise<T> {
    try {
      const token = accessToken || this.accessToken;
      const account = accountId || this.accountId;

      if (!token) {
        throw new Error('No access token provided');
      }

      const headers: Record<string, string> = {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      };

      // Add account ID header if available
      if (account) {
        headers['X-Account-ID'] = account;
      }

      const response = await fetch(`${this.baseUrl}${path}`, {
        method: 'GET',
        headers,
      });

      const text = await response.text();
      try {
        const data = JSON.parse(text);
        if (!response.ok) {
          console.error('API Error Response:', data);
          throw new Error(data.error || 'Request failed');
        }
        return data;
      } catch (parseError) {
        console.error('Failed to parse API response:', text, parseError);
        throw new Error(`Invalid API response: ${text}`);
      }
    } catch (error) {
      console.error('Request failed:', error);
      throw error;
    }
  }

  /**
   * Creates a new account in the Cyphera system
   * @param accountData - The account creation data
   * @returns Promise<InitializeAccountResponse>
   * @throws Error if the API call fails
   */
  async initializeAccount(accountData: CreateAccountRequest): Promise<InitializeAccountResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/admin/accounts/initialize`, {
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
          throw new Error(data.error || 'Failed to create account');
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
   * Updates company information for an account
   * @param accountId - The account ID to update
   * @param companyData - The company data to update
   * @returns Promise with the updated account response
   * @throws Error if the request fails
   */
  async updateCompanyInfo(
    accountId: string,
    companyData: Partial<CreateAccountRequest>
  ): Promise<AccountResponse> {
    if (!this.accessToken) {
      throw new Error('No access token provided');
    }

    try {
      // TODO: on the backend, we need to check if the user has the permission to update their company info
      const response = await fetch(`${this.baseUrl}/accounts/${accountId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.accessToken}`,
        },
        body: JSON.stringify(companyData),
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
}
