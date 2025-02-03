import type { Session } from '@auth0/nextjs-auth0';

/**
 * Base API class for handling Cyphera API requests
 * Contains core functionality for authentication and request handling
 */
export class CypheraAPI {
  protected baseUrl: string;
  protected apiKey: string;
  protected auth0_token?: string;
  protected account_id?: string;
  protected workspace_id?: string;
  protected user_id?: string;

  constructor() {
    // Ensure the base URL ends with /api/v1
    const baseUrl = process.env.CYPHERA_API_BASE_URL || 'http://localhost:8000';
    this.baseUrl = baseUrl.endsWith('/api/v1') ? baseUrl : `${baseUrl}/api/v1`;
    this.apiKey = process.env.CYPHERA_API_KEY || '';
  }

  /**
   * Returns the headers needed for API requests
   */
  protected getHeaders(): Record<string, string> {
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
