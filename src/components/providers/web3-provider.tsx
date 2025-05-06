'use client';

import { ReactNode, useState, useEffect } from 'react';
import { WagmiProvider, type State } from 'wagmi';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react'; // Import the loader icon

import { createWagmiConfigFromNetworks, createBaseConfig } from '@/lib/web3/config';
import type { NetworkResponse } from '@/types/api';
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
  const [fetchedNetworks, setFetchedNetworks] = useState<NetworkResponse[]>([]);
  const [isInitializing, setIsInitializing] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [isMetaMaskMissing, setIsMetaMaskMissing] = useState(false);

  // Effect for MetaMask detection and event listeners
  useEffect(() => {
    // Check only runs on the client
    if (typeof window !== 'undefined') {
      if (window.ethereum && window.ethereum.isMetaMask) {
        setIsMetaMaskMissing(false);
        console.log('MetaMask detected.');

        const handleAccountsChanged = (accounts: string[]) => {
          console.log('MetaMask accounts changed:', accounts);
          // Potentially update app state or trigger actions based on account change
          if (accounts.length === 0) {
            console.log('MetaMask disconnected or locked.');
          }
        };

        const handleChainChanged = (chainId: string) => {
          console.log('MetaMask chain changed to:', chainId);
          // Reload the page when the chain changes as recommended by MetaMask docs
          window.location.reload();
        };

        // Add listeners
        window.ethereum.on('accountsChanged', handleAccountsChanged);
        window.ethereum.on('chainChanged', handleChainChanged);

        // Cleanup function
        return () => {
          if (window.ethereum) {
            window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
            window.ethereum.removeListener('chainChanged', handleChainChanged);
          }
        };
      } else {
        console.warn('MetaMask not detected.');
        setIsMetaMaskMissing(true);
        setIsInitializing(false); // Stop initialization if MM is missing
      }
    } else {
      // Cannot detect on server, assume missing for initial state perhaps?
      // Or rely on client-side check only.
      // For now, we let client-side effect handle it.
    }
    // Only depend on window.ethereum properties potentially changing?
    // Empty array ensures it runs once on mount like before.
  }, []);

  // Effect for fetching network config (only if MetaMask was detected)
  useEffect(() => {
    // Do not proceed if MetaMask is required but missing
    if (isMetaMaskMissing) return;

    async function initializeConfig() {
      // Renamed isLoading to isInitializing to avoid conflict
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
        const networks: NetworkResponse[] = await response.json();

        const validNetworks = networks.filter((n) => n.chain_id);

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

    // Only initialize if MetaMask check passed (isMetaMaskMissing is false)
    if (!isMetaMaskMissing) {
      void initializeConfig();
    }
    // Depend on isMetaMaskMissing to re-trigger or skip
  }, [isMetaMaskMissing]);

  // Render state: MetaMask Missing
  if (isMetaMaskMissing) {
    return (
      <div>
        <h2>MetaMask Required</h2>
        <p>
          This application requires the MetaMask browser extension to function. Please install or
          enable MetaMask and refresh the page.
        </p>
        {/* Optionally add a link to MetaMask */}
        <a href="https://metamask.io/download/" target="_blank" rel="noopener noreferrer">
          Install MetaMask
        </a>
      </div>
    );
  }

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
