import { NetworkWithTokensResponse } from '@/types/network';
import { NetworksAPI } from '@/services/cyphera-api/networks';

/**
 * Fetches all active networks (including testnets)
 */
export async function getNetworksWithTokens(): Promise<NetworkWithTokensResponse[]> {
  try {
    // Instantiate the NetworksAPI service
    const networksApi = new NetworksAPI();

    // Call the public API method
    // The API route defaults to active: true and handles testnet param if present.
    // For a common server-side utility, fetching all active=true networks is a sensible default.
    const networks = await networksApi.getNetworksWithTokens({ active: true });

    // console.log('common networks', networks); // Optional: keep for debugging if needed, or remove
    return networks || []; // Ensure it returns an empty array on null/undefined
  } catch (error) {
    console.error('Failed to fetch networks directly from service:', error);
    return [];
  }
}
