'use client';

import { ReactNode, useState, useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// Web3Auth imports
import { Web3AuthProvider, type Web3AuthContextConfig } from '@web3auth/modal/react';
import { WagmiProvider } from '@web3auth/modal/react/wagmi'; // Use Web3Auth's Wagmi provider
import { WEB3AUTH_NETWORK } from '@web3auth/modal';
// Account abstraction is handled automatically by web3auth/wagmi integration

import type { NetworkWithTokensResponse } from '@/types/network';
import { NetworkProvider } from '@/contexts/network-context';
import { getFallbackNetwork, getNetworkConfigs } from '@/lib/web3/config/networks';

// Create a TanStack Query client
const queryClient = new QueryClient();

// Web3Auth configuration
const clientId = process.env.NEXT_PUBLIC_WEB3AUTH_CLIENT_ID || '';

// Note: Account Abstraction is handled automatically by web3auth/wagmi integration
// No explicit configuration needed in the provider

const web3AuthContextConfig: Web3AuthContextConfig = {
  web3AuthOptions: {
    clientId,
    web3AuthNetwork: WEB3AUTH_NETWORK.SAPPHIRE_DEVNET,
    ssr: false,
  },
};

interface Web3ProviderProps {
  children: ReactNode;
}

// Optimized fallback networks - use centralized config directly
function getFallbackNetworks(): NetworkWithTokensResponse[] {
  try {
    const fallbackNetworkConfig = getFallbackNetwork();

    return [
      {
        network: {
          id: fallbackNetworkConfig.chainId.toString(),
          object: 'network',
          name: fallbackNetworkConfig.name,
          type: fallbackNetworkConfig.isTestnet ? 'Testnet' : 'Mainnet',
          chain_id: fallbackNetworkConfig.chainId,
          network_type: 'evm',
          circle_network_type: fallbackNetworkConfig.circleNetworkType,
          is_testnet: fallbackNetworkConfig.isTestnet,
          block_explorer_url: fallbackNetworkConfig.explorerUrl,
          active: true,
          created_at: Date.now(),
          updated_at: Date.now(),
        },
        tokens: [
          {
            id: `${fallbackNetworkConfig.chainId}-eth`,
            object: 'token',
            network_id: fallbackNetworkConfig.chainId.toString(),
            name: fallbackNetworkConfig.chain.nativeCurrency.name,
            symbol: fallbackNetworkConfig.chain.nativeCurrency.symbol,
            decimals: fallbackNetworkConfig.chain.nativeCurrency.decimals,
            contract_address: '',
            gas_token: true,
            active: true,
            created_at: Date.now(),
            updated_at: Date.now(),
          },
        ],
      },
    ];
  } catch (error) {
    console.warn('Failed to get centralized fallback network, using hardcoded fallback:', error);

    // Ultra-safe hardcoded fallback
    return [
      {
        network: {
          id: 'base-sepolia',
          object: 'network',
          name: 'Base Sepolia',
          type: 'Sepolia',
          chain_id: 84532,
          network_type: 'evm',
          circle_network_type: 'BASE-SEPOLIA',
          is_testnet: true,
          block_explorer_url: 'https://sepolia.basescan.org',
          active: true,
          created_at: Date.now(),
          updated_at: Date.now(),
        },
        tokens: [
          {
            id: 'base-sepolia-eth',
            object: 'token',
            network_id: 'base-sepolia',
            name: 'Ethereum',
            symbol: 'ETH',
            decimals: 18,
            contract_address: '',
            gas_token: true,
            active: true,
            created_at: Date.now(),
            updated_at: Date.now(),
          },
        ],
      },
    ];
  }
}

// Optimized network conversion
function convertCentralizedNetworksToFormat(): NetworkWithTokensResponse[] {
  try {
    const networkConfigs = getNetworkConfigs();

    return Object.values(networkConfigs).map((config) => ({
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
      tokens: [
        {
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
        },
      ],
    }));
  } catch (error) {
    console.warn('Failed to convert centralized networks, using fallback:', error);
    return getFallbackNetworks();
  }
}

// Optimized network provider wrapper
function NetworkProviderWrapper({ children }: { children: ReactNode }) {
  const [networks, setNetworks] = useState<NetworkWithTokensResponse[]>(() => {
    // Initialize immediately with centralized config networks
    return convertCentralizedNetworksToFormat();
  });

  // Background API fetch (non-blocking)
  useEffect(() => {
    // Only fetch in browser environment
    if (typeof window === 'undefined') return;

    async function fetchNetworks() {
      try {
        const response = await fetch('/api/networks?active=true', {
          headers: {
            'Cache-Control': 'max-age=300',
          },
        });

        if (response.ok) {
          const apiNetworks: NetworkWithTokensResponse[] = await response.json();
          const validNetworks = apiNetworks.filter((n) => n.network.chain_id && n.network.active);
          if (validNetworks.length > 0) {
            console.log('✅ Updated to API networks:', validNetworks.length, 'networks found');
            setNetworks(validNetworks);
          }
        }
      } catch (err) {
        console.warn('⚠️ Failed to fetch networks from API, using centralized configuration:', err);
      }
    }

    // Fetch networks in background without blocking UI
    fetchNetworks();
  }, []);

  return <NetworkProvider networks={networks}>{children}</NetworkProvider>;
}

export function Web3Provider({ children }: Web3ProviderProps) {
  // Web3Auth configured with automatic smart account support
  console.log('✅ Web3Auth configured with automatic smart account support');

  return (
    <Web3AuthProvider config={web3AuthContextConfig}>
      <QueryClientProvider client={queryClient}>
        <WagmiProvider>
          <NetworkProviderWrapper>{children}</NetworkProviderWrapper>
        </WagmiProvider>
      </QueryClientProvider>
    </Web3AuthProvider>
  );
}
