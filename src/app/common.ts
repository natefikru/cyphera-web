import { NetworkResponse } from '@/types/api';

/**
 * Fetches all active networks (including testnets)
 */
export async function getNetworksWithTokens(): Promise<NetworkResponse[]> {
  try {
    // Construct absolute URL for server-side fetch
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const apiUrl = `${baseUrl}/api/networks?active=true`;

    const response = await fetch(apiUrl, {
      cache: 'no-store',
    });

    if (!response.ok) {
      let errorMsg = `Failed to fetch networks: ${response.status}`;
      try {
        const errorData = await response.json();
        errorMsg = errorData.error || errorMsg;
      } catch {
        console.log('Failed to parse networks json');
      }
      throw new Error(errorMsg);
    }

    // API route returns the array directly
    const networks: NetworkResponse[] = await response.json();
    console.log('route networks', networks);
    return networks;
  } catch (error) {
    console.error('Failed to fetch networks:', error);
    return [];
  }
}
