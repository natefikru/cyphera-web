import type { CypheraSupabaseUser } from '@/types/supabase';

/**
 * Base API class for handling Cyphera API requests
 * Contains core functionality for authentication and request handling
 */
export class CypheraAPI {
  protected baseUrl: string;
  protected apiKey: string;
  protected access_token?: string;
  protected account_id?: string;
  protected workspace_id?: string;
  protected user_id?: string;

  constructor() {
    // Get the base URL from environment variables
    const baseUrl = process.env.CYPHERA_API_BASE_URL || 'http://localhost:8000';
    
    // Ensure the base URL ends with /api/v1
    if (baseUrl.endsWith('/api/v1')) {
      this.baseUrl = baseUrl;
    } else if (baseUrl.endsWith('/')) {
      this.baseUrl = `${baseUrl}api/v1`;
    } else {
      this.baseUrl = `${baseUrl}/api/v1`;
    }
    
    // Get the API key from environment variables
    this.apiKey = process.env.CYPHERA_API_KEY || '';
  }

  /**
   * Returns the headers needed for API requests
   */
  protected getHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (this.access_token) {
      headers['Authorization'] = `Bearer ${this.access_token}`;
    }

    if (this.account_id) {
      headers['X-Account-ID'] = this.account_id;
    }

    if (this.workspace_id) {
      headers['X-Workspace-ID'] = this.workspace_id;
    }

    if (this.user_id) {
      headers['X-User-ID'] = this.user_id;
    }

    return headers;
  }

  protected getPublicHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      'X-API-Key': this.apiKey,
      'Content-Type': 'application/json',
    };
    return headers;
  }

  /**
   * Sets the request data from the Supabase user
   */
  setRequestData(user: CypheraSupabaseUser) {
    this.access_token = user.access_token;
    this.account_id = user.account_id;
    this.workspace_id = user.workspace_id;
    this.user_id = user.user_id;
  }

  /**
   * Helper method to handle API responses
   */
  protected async handleResponse<T>(response: Response): Promise<T> {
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
  }
}
