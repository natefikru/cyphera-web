'use client';

import { createConfig, http } from 'wagmi';
import type { Chain } from 'viem';
import { injected } from 'wagmi/connectors';
import type { NetworkWithTokensResponse } from '@/types/network';
import { TokenResponse } from '@/types/token';
import { getNetworkConfigs, getNetworkConfig } from '@/lib/web3/config/networks';

// Keep this function for non-Ethereum networks
function formatNetworkNameForRpc(name: string): string {
  if (!name) return '';
  return name.toLowerCase().replace(/\s+/g, '-');
}

// Helper function to transform backend network data to Wagmi Chain format
function transformNetworkToWagmiChain(network: NetworkWithTokensResponse): Chain | null {

  let nativeCurrencyToken: TokenResponse | undefined = network.tokens?.find(
    (token) => token.gas_token === true
  );

  // Fallback: Create default ETH token if no gas token found
  if (!nativeCurrencyToken) {
    // Create a default ETH token for the network
    nativeCurrencyToken = {
      id: `${network.network.id}-eth-fallback`,
      object: 'token',
      network_id: network.network.id,
      name: 'Ethereum',
      symbol: 'ETH',
      decimals: 18,
      contract_address: '', // Native token has no contract address
      gas_token: true,
      active: true,
      created_at: Date.now(),
      updated_at: Date.now(),
    };
  }

  // Get RPC URL from centralized config
  let rpcUrl: string;
  try {
    const networkConfig = getNetworkConfig(network.network.chain_id);
    rpcUrl = networkConfig.rpcUrl;
  } catch (error) {
    console.warn(`Failed to get RPC URL for chain ${network.network.chain_id}:`, error);
        return null;
  }

  const chainResult = {
    id: network.network.chain_id,
    name: network.network.name,
    nativeCurrency: {
      name: nativeCurrencyToken.name,
      symbol: nativeCurrencyToken.symbol,
      decimals: nativeCurrencyToken.decimals || 18,
    },
    // Use the RPC URL from centralized config
    rpcUrls: {
      default: { http: [rpcUrl] },
      public: { http: [rpcUrl] },
    },
    blockExplorers: {
      default: {
        name: network.network.block_explorer_url || 'Explorer',
        url: network.network.block_explorer_url || '',
      },
    },
    testnet: network.network.is_testnet,
  } as const;
  return chainResult;
}

// Helper to create chains and transports for Wagmi config
export function createWagmiConfigFromNetworks(networks: NetworkWithTokensResponse[]): {
  chains: readonly [Chain, ...Chain[]];
  transports: Record<number, ReturnType<typeof http>>;
} {
  if (!networks || networks.length === 0) {
    throw new Error('No networks provided for Wagmi config');
  }

  const chains = networks
    .map((n) => transformNetworkToWagmiChain(n as NetworkWithTokensResponse))
    .filter((chain): chain is Chain => chain !== null);

  if (chains.length === 0) {
    throw new Error(
      'Failed to create any valid chains for Wagmi config. Check network data and API configuration.'
    );
  }

  const transports: Record<number, ReturnType<typeof http>> = {};
  chains.forEach((chain) => {
    // Get the RPC URL from centralized config
    try {
      const networkConfig = getNetworkConfig(chain.id);
      transports[chain.id] = http(networkConfig.rpcUrl);
    } catch (error) {
      console.warn(
        `[createWagmiConfigFromNetworks] Failed to get RPC URL for chain ${chain.name}, transport not created:`,
        error
      );
    }
  });

  const finalChains = chains as [Chain, ...Chain[]];

  return {
    chains: finalChains,
    transports,
  };
}

// Fallback Wagmi config using centralized network configuration
export function createFallbackWagmiConfig() {
  const networkConfigs = getNetworkConfigs();
  
  // Convert centralized config to the format expected by createWagmiConfigFromNetworks
  const fallbackNetworks: NetworkWithTokensResponse[] = Object.values(networkConfigs).map(config => ({
    network: {
      id: config.chainId.toString(),
      object: 'network',
      name: config.name,
      type: config.isTestnet ? 'Testnet' : 'Mainnet',
      chain_id: config.chainId,
      network_type: 'evm',
      circle_network_type: config.circleNetworkType,
      is_testnet: config.isTestnet,
      block_explorer_url: config.explorerUrl,
      active: true,
      created_at: Date.now(),
      updated_at: Date.now(),
    },
    tokens: [{
      id: `${config.chainId}-eth`,
      object: 'token',
      network_id: config.chainId.toString(),
      name: config.chain.nativeCurrency.name,
      symbol: config.chain.nativeCurrency.symbol,
      decimals: config.chain.nativeCurrency.decimals,
      contract_address: '',
      gas_token: true,
      active: true,
      created_at: Date.now(),
      updated_at: Date.now(),
    }]
  }));

  return createWagmiConfigFromNetworks(fallbackNetworks);
}

// Default Wagmi config factory
export function createDefaultWagmiConfig() {
  try {
    return createFallbackWagmiConfig();
  } catch (error) {
    console.error('Failed to create Wagmi config:', error);
    throw new Error('Unable to initialize Web3 configuration. Please check your environment setup.');
  }
}

// Create a custom injected connector with specific options
const metaMaskConnector = injected({
  target: 'metaMask',
  shimDisconnect: true,
});

// Modified function to accept chains and transports
export const createBaseConfig = ({
  chains,
  transports,
}: {
  chains: readonly [Chain, ...Chain[]];
  transports: Record<number, ReturnType<typeof http>>;
}) => {
  return createConfig({
    chains,
    transports,
    connectors: [metaMaskConnector],
    // ssr: true, // Consider adding if passing config via RSC/SSR
  });
};

// Default config export is removed or conditional
// The config should now be created dynamically where network data is available
// Example (remove or adapt this): Place this in a Provider component
// export const config = createBaseConfig({ chains: [/* default chain? */], transports: {/* default transport? */} });
