'use client';

import { createConfig, http } from 'wagmi';
import type { Chain } from 'viem';
import { injected } from 'wagmi/connectors';
import type { NetworkWithTokensResponse } from '@/types/network';
import { TokenResponse } from '@/types/token';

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

  // --- RPC URL Logic ---
  let rpcUrl: string;
  
  // Handle different networks with appropriate RPC providers
  switch (network.network.name) {
    case 'Base Mainnet':
      rpcUrl = 'https://mainnet.base.org';
      break;
    case 'Base Sepolia':
      rpcUrl = 'https://sepolia.base.org';
      break;
    case 'Ethereum Sepolia':
      const infuraApiKey = process.env.NEXT_PUBLIC_INFURA_API_KEY;
      if (!infuraApiKey) {
        return null;
      }
      rpcUrl = `https://sepolia.infura.io/v3/${infuraApiKey}`;
      break;
    case 'Ethereum Goerli':
      const infuraApiKeyGoerli = process.env.NEXT_PUBLIC_INFURA_API_KEY;
      if (!infuraApiKeyGoerli) {
        return null;
      }
      rpcUrl = `https://goerli.infura.io/v3/${infuraApiKeyGoerli}`;
      break;
    default:
      // For unknown networks, try to construct a generic RPC URL
      const networkSubdomain = formatNetworkNameForRpc(network.network.name);
      const fallbackInfuraKey = process.env.NEXT_PUBLIC_INFURA_API_KEY;
      if (!fallbackInfuraKey) {
        return null;
      }
      rpcUrl = `https://${networkSubdomain}.infura.io/v3/${fallbackInfuraKey}`;
      break;
  }
  // --- End RPC URL Logic ---

  const chainResult = {
    id: network.network.chain_id,
    name: network.network.name,
    nativeCurrency: {
      name: nativeCurrencyToken.name,
      symbol: nativeCurrencyToken.symbol,
      decimals: nativeCurrencyToken.decimals || 18,
    },
    // Use the constructed Infura URL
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
      'Failed to create any valid chains for Wagmi config. Check network data and Infura API key.'
    );
  }

  const transports: Record<number, ReturnType<typeof http>> = {};
  chains.forEach((chain) => {
    // Pull the Infura URL directly from the transformed chain object
    const rpcUrl = chain.rpcUrls.default.http[0];
    if (rpcUrl) {
      transports[chain.id] = http(rpcUrl);
    } else {
      console.warn(
        `[createWagmiConfigFromNetworks] Missing RPC URL for chain ${chain.name}, transport not created.`
      );
    }
  });

  const finalChains = chains as [Chain, ...Chain[]];

  return {
    chains: finalChains,
    transports,
  };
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
