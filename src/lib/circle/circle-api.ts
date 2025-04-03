/**
 * Circle Web3 Services API configuration
 */
import { W3SSdk } from '@circle-fin/w3s-pw-web-sdk';

// Circle API base URL from environment variables
const CIRCLE_API_URL = process.env.NEXT_PUBLIC_CIRCLE_API_URL || 'https://api.circle.com/v1/w3s';

/**
 * Helper functions for working with the Circle API directly from the frontend
 * Note: Most Circle API operations should go through the backend
 */

/**
 * Get the Circle API base URL
 * @returns The Circle API base URL
 */
export function getCircleApiUrl(): string {
  return CIRCLE_API_URL;
}

/**
 * Execute a challenge ID using the Circle Web SDK
 * This function is meant to be used with the Circle Web SDK client
 *
 * @param client - The Circle Web SDK client
 * @param challengeId - The challenge ID to execute
 * @returns A promise that resolves when the challenge is executed
 */
export function executeChallenge(client: W3SSdk, challengeId: string): Promise<void> {
  if (!client || !challengeId) {
    return Promise.reject(new Error('Client or challengeId is missing'));
  }

  // The execute method doesn't return a promise, so we wrap it in one
  return new Promise<void>((resolve) => {
    client.execute(challengeId);
    resolve();
  });
}
