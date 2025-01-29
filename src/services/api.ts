import { CreateAccountRequest, AccountResponse } from '@/types/api';

/**
 * Service class for handling API calls to the Cyphera backend
 */
export class CypheraAPI {
  private baseUrl: string;
  private apiKey: string;

  constructor() {
    this.baseUrl = process.env.CYPHERA_API_BASE_URL || 'http://localhost:8000';
    this.apiKey = process.env.CYPHERA_API_KEY || '';
  }

  /**
   * Creates a new account in the Cyphera system
   * @param accountData - The account creation data
   * @returns Promise<AccountResponse>
   * @throws Error if the API call fails
   */
  async createAccount(accountData: CreateAccountRequest): Promise<AccountResponse> {
    const response = await fetch(`${this.baseUrl}/admin/accounts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.apiKey,
      },
      body: JSON.stringify(accountData),
    });

    const text = await response.text();

    try {
      const data = JSON.parse(text);
      if (!response.ok) {
        throw new Error(data.error || 'Failed to create account');
      }
      return data;
    } catch (e) {
      console.error('API Response:', text, e);
      throw new Error(`Failed to parse response: ${text}`);
    }
  }
}
