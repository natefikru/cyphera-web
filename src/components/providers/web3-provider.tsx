'use client';

import { ReactNode, useState, useEffect } from 'react';
import { WagmiProvider, type State } from 'wagmi';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react'; // Import the loader icon

import { createWagmiConfigFromNetworks, createBaseConfig } from '@/lib/web3/config';
import type { NetworkWithTokensResponse } from '@/types/network';
import { NetworkProvider } from '@/contexts/network-context'; // Import NetworkProvider

// Create a TanStack Query client
// Consider moving this to a more global provider if used elsewhere
const queryClient = new QueryClient();

interface Web3ProviderProps {
  children: ReactNode;
  initialState?: State;
}

export function Web3Provider({ children, initialState }: Web3ProviderProps) {
  const [config, setConfig] = useState<ReturnType<typeof createBaseConfig> | null>(null);
  // Add state for the fetched networks
  const [fetchedNetworks, setFetchedNetworks] = useState<NetworkWithTokensResponse[]>([]);
  const [isInitializing, setIsInitializing] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  // Effect for fetching network config
  useEffect(() => {
    async function initializeConfig() {
      setIsInitializing(true);
      setError(null);
      setFetchedNetworks([]); // Reset networks on re-init
      try {
        // Fetch from the internal API route instead of directly
        const response = await fetch('/api/networks?active=true'); // Fetch active networks

        if (!response.ok) {
          // Try to parse error message from API route response
          let errorMsg = `Failed to fetch networks: ${response.status}`;
          try {
            const errorData = await response.json();
            errorMsg = errorData.error || errorMsg;
          } catch {
            // Ignore if response wasn't JSON
          }
          throw new Error(errorMsg);
        }

        // API route directly returns the array based on the route.ts code
        const networks: NetworkWithTokensResponse[] = await response.json();

        const validNetworks = networks.filter((n) => n.network.chain_id);

        if (validNetworks.length === 0) {
          throw new Error('No valid active mainnet networks received from the backend.');
        }

        // Store the fetched networks for the NetworkProvider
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

    // Initialize config regardless of MetaMask presence
    void initializeConfig();
  }, []);

  // Render state: Initializing Config
  if (isInitializing) {
    // Center the spinner on the screen
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-12 w-12 animate-spin text-purple-600" />
      </div>
    );
  }

  // Render state: Error during initialization
  if (error) {
    // TODO: Implement a proper error boundary or display component
    return <div>Error initializing Web3: {error.message}</div>;
  }

  // Render state: Config successfully created
  if (config) {
    return (
      <QueryClientProvider client={queryClient}>
        <WagmiProvider config={config} initialState={initialState}>
          <NetworkProvider networks={fetchedNetworks}>{children}</NetworkProvider>
        </WagmiProvider>
      </QueryClientProvider>
    );
  }

  // Fallback render state (should not typically be reached)
  return <div>Unexpected error initializing Web3 provider.</div>;
}
