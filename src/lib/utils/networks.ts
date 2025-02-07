import { NetworkResponse } from '@/types/api';

export interface NetworkOption {
  networkId: string;
  networkName: string;
  chainId: number;
  type: string;
  tokens: TokenOption[];
}

export interface TokenOption {
  tokenId: string;
  tokenName: string;
  symbol: string;
  contractAddress: string;
  gasToken: boolean;
}

/**
 * Filters and transforms network data to only include active networks with active tokens
 * @param networks - Array of network responses from the API
 * @returns Filtered and transformed network options for product token selection
 */
export function getActiveNetworkOptions(networks: NetworkResponse[]): NetworkOption[] {
  return networks
    .filter((network) => {
      // Only include active networks that have at least one active token
      const hasActiveTokens = network.tokens.some((token) => token.active);
      return network.active && hasActiveTokens;
    })
    .map((network) => ({
      networkId: network.id,
      networkName: network.name,
      chainId: network.chain_id,
      type: network.type,
      tokens: network.tokens
        .filter((token) => token.active)
        .map((token) => ({
          tokenId: token.id,
          tokenName: token.name,
          symbol: token.symbol,
          contractAddress: token.contract_address,
          gasToken: token.gas_token,
        })),
    }));
}

/**
 * Groups selected tokens by network for better organization
 * @param selectedTokens - Array of selected token IDs in the format "networkId:tokenId"
 * @param networks - Available network options
 * @returns Grouped and formatted selection data
 */
export function formatSelectedTokens(
  selectedTokens: string[],
  networks: NetworkOption[]
): { network: string; token: string; symbol: string }[] {
  return selectedTokens.map((selection) => {
    const [networkId, tokenId] = selection.split(':');
    const network = networks.find((n) => n.networkId === networkId);
    const token = network?.tokens.find((t) => t.tokenId === tokenId);

    return {
      network: network?.networkName || 'Unknown Network',
      token: token?.tokenName || 'Unknown Token',
      symbol: token?.symbol || '???',
    };
  });
}
