'use client';

import { createConfig, http } from 'wagmi';
import type { Chain } from 'viem';
import { injected } from 'wagmi/connectors';
import type { NetworkResponse, TokenResponse as ApiTokenResponse } from '@/types/api';

// Extend backend types locally if needed for missing fields during transformation
interface NetworkResponseWithExtras extends NetworkResponse {
  // rpc_urls is no longer expected from backend for URL generation
  block_explorer?: { name: string; url: string };
}

interface TokenResponseWithExtras extends ApiTokenResponse {
  decimals?: number; // Add decimals as optional
}

// Keep this function for non-Ethereum networks
function formatNetworkNameForRpc(name: string): string {
  if (!name) return '';
  return name.toLowerCase().replace(/\s+/g, '-');
}

// Helper function to transform backend network data to Wagmi Chain format
function transformNetworkToWagmiChain(network: NetworkResponseWithExtras): Chain | null {
  const nativeCurrencyToken: TokenResponseWithExtras | undefined = network.tokens.find(
    (token) => token.gas_token
  );

  if (!nativeCurrencyToken) {
    console.warn(
      `Native currency (gas_token=true) not found for network: ${network.name} (ID: ${network.id}). Skipping chain.`
    );
    return null;
  }

  // --- Infura URL Logic ---
  const infuraApiKey = process.env.NEXT_PUBLIC_INFURA_API_KEY;
  if (!infuraApiKey) {
    console.error(
      'Infura API Key (NEXT_PUBLIC_INFURA_API_KEY) is not defined in environment variables. Skipping chain:',
      network.name
    );
    return null;
  }

  let networkSubdomain: string;
  switch (network.name) {
    case 'Ethereum Mainnet':
      networkSubdomain = 'mainnet';
      break;
    case 'Ethereum Sepolia':
      networkSubdomain = 'sepolia';
      break;
    case 'Ethereum Goerli': // Assuming "Hoodi" was meant to be Goerli - adjust if needed
      networkSubdomain = 'goerli';
      break;
    default:
      // For other networks, use the formatted name
      networkSubdomain = formatNetworkNameForRpc(network.name);
      break;
  }

  if (!networkSubdomain) {
    console.warn(
      `Could not determine network subdomain for RPC URL: ${network.name}. Skipping chain.`
    );
    return null;
  }

  const infuraRpcUrl = `https://${networkSubdomain}.infura.io/v3/${infuraApiKey}`;
  // --- End Infura URL Logic ---

  return {
    id: network.chain_id,
    name: network.name,
    nativeCurrency: {
      name: nativeCurrencyToken.name,
      symbol: nativeCurrencyToken.symbol,
      decimals: nativeCurrencyToken.decimals || 18,
    },
    // Use the constructed Infura URL
    rpcUrls: {
      default: { http: [infuraRpcUrl] },
      public: { http: [infuraRpcUrl] },
    },
    blockExplorers: {
      default: {
        name: network.block_explorer?.name || 'Explorer',
        url: network.block_explorer?.url || '',
      },
    },
    testnet: network.is_testnet,
  } as const;
}

// Helper to create chains and transports for Wagmi config
export function createWagmiConfigFromNetworks(networks: NetworkResponse[]): {
  chains: readonly [Chain, ...Chain[]];
  transports: Record<number, ReturnType<typeof http>>;
} {
  if (!networks || networks.length === 0) {
    throw new Error('No networks provided for Wagmi config');
  }

  const chains = networks
    .map((n) => transformNetworkToWagmiChain(n as NetworkResponseWithExtras))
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
      console.warn(`Missing RPC URL for chain ${chain.name}, transport not created.`);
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
