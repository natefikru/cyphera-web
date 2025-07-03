'use client';

import { ReactNode, useState, useEffect } from 'react';
import { type State } from 'wagmi';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// Web3Auth imports
import { Web3AuthProvider, type Web3AuthContextConfig } from "@web3auth/modal/react";
import { WagmiProvider } from "@web3auth/modal/react/wagmi"; // Use Web3Auth's Wagmi provider
import { IWeb3AuthState, WEB3AUTH_NETWORK } from "@web3auth/modal";
import { 
  AccountAbstractionProvider, 
  SafeSmartAccount 
} from "@web3auth/account-abstraction-provider";
import { CHAIN_NAMESPACES } from "@web3auth/base";

import type { NetworkWithTokensResponse } from '@/types/network';
import { NetworkProvider } from '@/contexts/network-context';
import { getFallbackNetwork, getNetworkConfigs } from '@/lib/web3/config/networks';

// Create a TanStack Query client
const queryClient = new QueryClient();

// Web3Auth configuration
const clientId = process.env.NEXT_PUBLIC_WEB3AUTH_CLIENT_ID || "";
const pimlicoApiKey = process.env.NEXT_PUBLIC_PIMLICO_API_KEY || "";

// Account Abstraction configuration for supported chains
const getAccountAbstractionConfig = () => {
  if (!pimlicoApiKey) {
    console.warn('⚠️ NEXT_PUBLIC_PIMLICO_API_KEY not found - Account Abstraction will not work');
    return undefined; // Return undefined to disable AA if no API key
  }

  try {
    const networkConfigs = getNetworkConfigs();
    
    const chains = Object.values(networkConfigs)
      .filter(config => config.pimlico.supported && config.pimlico.bundlerUrl && config.pimlico.paymasterUrl)
      .map(config => {
        console.log(`🔧 Configuring AA for chain ${config.chainId} (${config.name}):`, {
          bundlerUrl: config.pimlico.bundlerUrl,
          paymasterUrl: config.pimlico.paymasterUrl,
        });
        
        // Create proper chain config as expected by Web3Auth
        const chainConfig = {
          chainNamespace: CHAIN_NAMESPACES.EIP155,
          chainId: `0x${config.chainId.toString(16)}`, // Web3Auth expects hex format
          rpcTarget: config.rpcUrl,
          displayName: config.name,
          blockExplorerUrl: config.explorerUrl,
          ticker: config.chain.nativeCurrency.symbol,
          tickerName: config.chain.nativeCurrency.name,
          logo: "https://cryptologos.cc/logos/ethereum-eth-logo.png", // Generic logo
        };

        // Create AccountAbstractionProvider for this chain
        return new AccountAbstractionProvider({
          config: {
            chainConfig,
            bundlerConfig: {
              url: config.pimlico.bundlerUrl,
            },
            smartAccountInit: new SafeSmartAccount(),
            paymasterConfig: {
              url: config.pimlico.paymasterUrl,
            },
          },
        });
      });

    if (chains.length === 0) {
      console.warn('⚠️ No valid chains configured for Account Abstraction');
      return undefined;
    }

    console.log('✅ Account Abstraction configured for chains:', chains.length, 'providers created');
    
    // For multi-chain, we'll use the first provider as the primary
    // Web3Auth will handle chain switching automatically
    return chains[0];
  } catch (error) {
    console.error('❌ Failed to configure Account Abstraction:', error);
    return undefined;
  }
};

const accountAbstractionConfig = getAccountAbstractionConfig();

const web3AuthContextConfig: Web3AuthContextConfig = {
  web3AuthOptions: {
    clientId,
    web3AuthNetwork: WEB3AUTH_NETWORK.SAPPHIRE_DEVNET,
    ssr: false,
    // Add account abstraction provider if it's valid
    ...(accountAbstractionConfig && { 
      accountAbstractionProvider: accountAbstractionConfig,
      useAAWithExternalWallet: false, // Use AA for Web3Auth wallets, EthereumProvider for external wallets
    }),
  }
};

interface Web3ProviderProps {
  children: ReactNode;
  initialState?: State;
  web3authInitialState?: IWeb3AuthState | undefined;
}

// Get fallback networks configuration using centralized config
function getFallbackNetworks(): NetworkWithTokensResponse[] {
  try {
    // Get the centralized fallback network (Base Sepolia)
    const fallbackNetworkConfig = getFallbackNetwork();
    
    // Convert to the expected format
    return [{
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
      tokens: [{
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
      }]
    }];
  } catch (error) {
    console.warn('Failed to get centralized fallback network, using hardcoded fallback:', error);
    
    // Ultra-safe hardcoded fallback
    return [{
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
      tokens: [{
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
      }]
    }];
  }
}

// Convert centralized network configs to the expected format
function convertCentralizedNetworksToFormat(): NetworkWithTokensResponse[] {
  try {
    const networkConfigs = getNetworkConfigs();
    
    return Object.values(networkConfigs).map(config => ({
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
  } catch (error) {
    console.warn('Failed to convert centralized networks, using fallback:', error);
    return getFallbackNetworks();
  }
}

// Simple wrapper for network context with fallback networks
function NetworkProviderWrapper({ children }: { children: ReactNode }) {
  const [networks, setNetworks] = useState<NetworkWithTokensResponse[]>([]);

  // Initialize with networks from centralized config
  useEffect(() => {
    // Start with centralized config networks as fallback
    const centralizedNetworks = convertCentralizedNetworksToFormat();
    setNetworks(centralizedNetworks);

    // Try to fetch real networks from API (client-side only)
    if (typeof window === 'undefined') return;

    async function fetchNetworks() {
      try {
        const response = await fetch('/api/networks?active=true');
        if (response.ok) {
          const apiNetworks: NetworkWithTokensResponse[] = await response.json();
          const validNetworks = apiNetworks.filter((n) => 
            n.network.chain_id && n.network.active
          );
          if (validNetworks.length > 0) {
            console.log('✅ Using API networks:', validNetworks.length, 'networks found');
            setNetworks(validNetworks);
          } else {
            console.log('⚠️ No valid networks from API, using centralized config');
          }
        }
      } catch (err) {
        console.warn('⚠️ Failed to fetch networks from API, using centralized configuration:', err);
      }
    }

    void fetchNetworks();
  }, []);

  return <NetworkProvider networks={networks}>{children}</NetworkProvider>;
}

export function Web3Provider({ children, initialState, web3authInitialState }: Web3ProviderProps) {
  // Log configuration status
  if (!pimlicoApiKey) {
    console.warn('⚠️ NEXT_PUBLIC_PIMLICO_API_KEY not found - Smart account features will be limited');
  } else if (!accountAbstractionConfig) {
    console.warn('⚠️ Account Abstraction configuration failed - Smart account deployment may not work');
  } else {
    console.log('✅ Web3Auth configured with Account Abstraction support');
  }

  return (
    <Web3AuthProvider config={web3AuthContextConfig}>
      <QueryClientProvider client={queryClient}>
        <WagmiProvider>
          <NetworkProviderWrapper>
            {children}
          </NetworkProviderWrapper>
        </WagmiProvider>
      </QueryClientProvider>
    </Web3AuthProvider>
  );
}
