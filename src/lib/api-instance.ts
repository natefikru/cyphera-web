import type { Session } from '@auth0/nextjs-auth0';
import { CypheraAPIClient } from '@/services/cyphera-api';

/**
 * Singleton instance of the CypheraAPIClient
 * This ensures we only create one instance of the API client
 */
class CypheraAPIInstance {
  private static instance: CypheraAPIClient | null = null;

  /**
   * Get the singleton instance of CypheraAPIClient
   * Creates a new instance if one doesn't exist
   */
  public static getInstance(): CypheraAPIClient {
    if (!CypheraAPIInstance.instance) {
      CypheraAPIInstance.instance = new CypheraAPIClient();
    }
    return CypheraAPIInstance.instance;
  }

  /**
   * Update the API instance with new session data
   * This should be called whenever the session changes
   */
  public static updateSession(session: Session | null): void {
    const api = CypheraAPIInstance.getInstance();
    if (session) {
      api.setRequestData(session);
    }
  }
}

/**
 * Get the CypheraAPIClient instance
 * This is the main export that should be used throughout the application
 */
export function getAPI(): CypheraAPIClient {
  return CypheraAPIInstance.getInstance();
}

/**
 * Update the API instance with new session data
 * This should be called from middleware or session change handlers
 */
export function updateAPISession(session: Session | null): void {
  CypheraAPIInstance.updateSession(session);
}
