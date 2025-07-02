'use client';

import { ReactNode, useState, useEffect } from 'react';
import { WagmiProvider, type State } from 'wagmi';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';

// Web3Auth imports
import { Web3AuthProvider, type Web3AuthContextConfig } from "@web3auth/modal/react";
import { IWeb3AuthState, WEB3AUTH_NETWORK } from "@web3auth/modal";

import { createWagmiConfigFromNetworks, createBaseConfig } from '@/lib/web3/config';
import type { NetworkWithTokensResponse } from '@/types/network';
import { NetworkProvider } from '@/contexts/network-context';

// Create a TanStack Query client
const queryClient = new QueryClient();

// Web3Auth configuration
const clientId = process.env.NEXT_PUBLIC_WEB3AUTH_CLIENT_ID || "";

const web3AuthContextConfig: Web3AuthContextConfig = {
    web3AuthOptions: {
      clientId,
      web3AuthNetwork: WEB3AUTH_NETWORK.SAPPHIRE_DEVNET,
      ssr: false,
      // Enable smart accounts with Pimlico bundler/paymaster
      accountAbstractionConfig: {
        chains: [
          {
            chainId: "0x14a34", // Base Sepolia (84532)
            bundlerConfig: {
              url: "https://api.pimlico.io/v2/84532/rpc?apikey=***REMOVED***",
            },
            paymasterConfig: {
              url: "https://api.pimlico.io/v2/84532/rpc?apikey=***REMOVED***",
            },
          },
          {
            chainId: "0xaa36a7", // Ethereum Sepolia (11155111)
            bundlerConfig: {
              url: "https://api.pimlico.io/v2/11155111/rpc?apikey=***REMOVED***",
            },
            paymasterConfig: {
              url: "https://api.pimlico.io/v2/11155111/rpc?apikey=***REMOVED***",
            },
          },
          {
            chainId: "0x2105", // Base Mainnet (8453)
            bundlerConfig: {
              url: "https://api.pimlico.io/v2/8453/rpc?apikey=***REMOVED***",
            },
            paymasterConfig: {
              url: "https://api.pimlico.io/v2/8453/rpc?apikey=***REMOVED***",
            },
          },
        ]
      }
    }
  };

interface Web3ProviderProps {
  children: ReactNode;
  initialState?: State;
  web3authInitialState?: IWeb3AuthState | undefined;
}

// Inner component that handles Wagmi configuration
function WagmiConfigProvider({ children, initialState }: { children: ReactNode; initialState?: State }) {
  const [config, setConfig] = useState<ReturnType<typeof createBaseConfig> | null>(null);
  const [fetchedNetworks, setFetchedNetworks] = useState<NetworkWithTokensResponse[]>([]);
  const [isInitializing, setIsInitializing] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  // Effect for fetching network config
  useEffect(() => {
    async function initializeConfig() {
      setIsInitializing(true);
      setError(null);
      setFetchedNetworks([]);
      try {
        const response = await fetch('/api/networks?active=true', {
          headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json',
          },
        });

        if (!response.ok) {
          let errorMsg = `Failed to fetch networks: ${response.status}`;
          try {
            const responseText = await response.text();
            console.error('❌ Networks API error response:', responseText);
            
            if (responseText.startsWith('{')) {
              const errorData = JSON.parse(responseText);
              errorMsg = errorData.error || errorMsg;
            } else {
              errorMsg = `${errorMsg} - Received HTML instead of JSON. Check if API route is working.`;
            }
          } catch (parseError) {
            console.error('❌ Failed to parse error response:', parseError);
          }
          throw new Error(errorMsg);
        }

        const responseText = await response.text();
        const networks: NetworkWithTokensResponse[] = JSON.parse(responseText);
        
        const validNetworks = networks.filter((n) => 
          n.network.chain_id && n.network.active
        );

        if (validNetworks.length === 0) {
          console.warn('⚠️ No valid networks from backend, using fallback configuration');
          
          const fallbackNetworks: NetworkWithTokensResponse[] = [{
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
          
          setFetchedNetworks(fallbackNetworks);
          const { chains, transports } = createWagmiConfigFromNetworks(fallbackNetworks);
          const wagmiConfig = createBaseConfig({ chains, transports });
          setConfig(wagmiConfig);
          return;
        }

        setFetchedNetworks(validNetworks);
        const { chains, transports } = createWagmiConfigFromNetworks(validNetworks);
        const wagmiConfig = createBaseConfig({ chains, transports });
        setConfig(wagmiConfig);
      } catch (err) {
        console.error('Failed to initialize Web3 config:', err);
        setError(err instanceof Error ? err : new Error('Unknown error initializing Web3'));
      } finally {
        setIsInitializing(false);
      }
    }

    void initializeConfig();
  }, []);

  // Render state: Initializing Config
  if (isInitializing) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-12 w-12 animate-spin text-purple-600" />
      </div>
    );
  }

  // Render state: Error during initialization
  if (error) {
    return <div>Error initializing Web3: {error.message}</div>;
  }

  // Render state: Config successfully created
  if (config) {
    return (
        <WagmiProvider config={config} initialState={initialState}>
          <NetworkProvider networks={fetchedNetworks}>{children}</NetworkProvider>
        </WagmiProvider>
    );
  }

  // Fallback render state
  return <div>Unexpected error initializing Web3 provider.</div>;
}

export function Web3Provider({ children, initialState, web3authInitialState }: Web3ProviderProps) {
  const [isClient, setIsClient] = useState(false);

  // Client-side rendering check
  useEffect(() => {
    setIsClient(true);
  }, []);

  // Don't render on server-side
  if (!isClient) {
    return (
      <QueryClientProvider client={queryClient}>
        {children}
      </QueryClientProvider>
    );
  }

  // On client-side, always provide Web3Auth context first
  return (
    <Web3AuthProvider config={web3AuthContextConfig}>
      <QueryClientProvider client={queryClient}>
        <WagmiConfigProvider initialState={initialState}>
          {children}
        </WagmiConfigProvider>
      </QueryClientProvider>
    </Web3AuthProvider>
  );
}
