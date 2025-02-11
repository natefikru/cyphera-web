import { ActaLinkError } from '@/lib/errors';

interface LoginRegisterAuthResponse {
  message: string;
}

interface LoginRegisterAuthRequest {
  address: string;
  message: string;
  signature: string;
  nonce: string;
}

/**
 * Creates a new instance of the ActaLink API client
 */
export const createActaLinkClient = () => {
  return new ActaLinkAPI();
};

/**
 * Base API class for handling ActaLink API requests
 */
export class ActaLinkAPI {
  protected baseUrl: string;
  protected apiKey: string;

  constructor() {
    this.baseUrl = 'https://api.billing.acta.link/api';
    this.apiKey = process.env.ACTALINK_API_KEY || '';
  }

  /**
   * Returns the headers needed for API requests
   */
  protected getHeaders(): Record<string, string> {
    return {
      'Content-Type': 'application/json',
      'x-api-key': this.apiKey,
    };
  }

  /**
   * Fetches a nonce from the ActaLink API
   * @returns Promise<string> The nonce string
   * @throws ActaLinkError if the request fails
   */
  async getNonce(): Promise<string> {
    try {
      const response = await fetch(`${this.baseUrl}/ct/nonce`, {
        method: 'GET',
        headers: this.getHeaders(),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const nonce = await response.text();
      return nonce;
    } catch (error) {
      console.error('Failed to fetch ActaLink nonce:', error);
      throw new ActaLinkError('Failed to fetch nonce from ActaLink');
    }
  }

  /**
   * Registers a new user with ActaLink using SIWE
   * @param data The authentication request data
   * @returns Promise<AuthResponse> The registration response
   * @throws ActaLinkError if the request fails
   */
  async register(data: LoginRegisterAuthRequest): Promise<LoginRegisterAuthResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/ct/register`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(data),
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Failed to register with ActaLink:', error);
      throw new ActaLinkError('Failed to register with ActaLink');
    }
  }

  /**
   * Logs in a user with ActaLink using SIWE
   * @param data The authentication request data
   * @returns Promise<AuthResponse> The login response
   * @throws ActaLinkError if the request fails
   */
  async login(data: LoginRegisterAuthRequest): Promise<LoginRegisterAuthResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/ct/login`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(data),
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Failed to login with ActaLink:', error);
      throw new ActaLinkError('Failed to login with ActaLink');
    }
  }
}
