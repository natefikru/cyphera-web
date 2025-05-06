import { NetworkResponse } from '@/types/api';

/**
 * Filters and transforms network data to only include active networks with active tokens
 * @param networks - Array of network responses from the API
 * @returns Filtered network options as NetworkResponse[]
 */
export function getActiveNetworkOptions(networks: NetworkResponse[]): NetworkResponse[] {
  return (
    networks
      .filter((network) => {
        // Filter 1: Only include active networks
        if (!network.active) return false;
        // Filter 2: Only include networks that have at least one active token
        return network.tokens.some((token) => token.active);
      })
      // Map over the filtered networks to filter their tokens internally
      .map((network) => {
        // Create a new network object to avoid modifying the original
        return {
          ...network, // Spread the original network properties
          // Replace the tokens array with only the active ones
          tokens: network.tokens.filter((token) => token.active),
        };
      })
  );
}

/**
 * Groups selected tokens by network for better organization
 * @param selectedTokens - Array of selected token IDs in the format "networkId:tokenId"
 * @param networks - Available network options
 * @returns Grouped and formatted selection data
 */
export function formatSelectedTokens(
  selectedTokens: string[],
  networks: NetworkResponse[]
): { network: string; token: string; symbol: string }[] {
  return selectedTokens.map((selection) => {
    const [networkId, tokenId] = selection.split(':');
    const network = networks.find((n) => n.id === networkId);
    const token = network?.tokens.find((t) => t.id === tokenId);

    return {
      network: network?.name || 'Unknown Network',
      token: token?.name || 'Unknown Token',
      symbol: token?.symbol || '???',
    };
  });
}
