'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { State, WagmiProvider } from 'wagmi';
import { config } from '@/lib/web3/config';
import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { CircleWebProvider } from '@/providers/circle-web-provider';

// Create query client with specific options to prevent excessive requests
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false, // Disable retries by default
      refetchOnWindowFocus: false, // Disable refetching on window focus
      staleTime: 60 * 1000, // Consider data fresh for 1 minute
    },
  },
});

interface MetaMaskError extends Error {
  code: number;
}

interface Web3ProviderProps {
  children: ReactNode;
  initialState?: State;
}

export function Web3Provider({ children, initialState }: Web3ProviderProps) {
  useEffect(() => {
    // Check if MetaMask is installed
    const isMetaMaskInstalled =
      typeof window !== 'undefined' &&
      typeof window.ethereum !== 'undefined' &&
      window.ethereum.isMetaMask;

    if (!isMetaMaskInstalled) {
      // Only log once during initialization, not on every render
      console.warn('MetaMask is not installed. Some features may not work correctly.');
      return; // Return early if MetaMask is not installed
    }

    // Function to check for pending requests
    const checkForPendingRequests = async () => {
      if (window.ethereum && window.ethereum.isMetaMask) {
        try {
          // Try to get accounts - this will fail with code -32002 if there's a pending request
          await window.ethereum.request({ method: 'eth_accounts' });
          // Don't log success - reduce noise
        } catch (error) {
          const metamaskError = error as MetaMaskError;
          if (metamaskError.code === -32002) {
            console.warn(
              'Detected pending MetaMask request. Please check your MetaMask extension.'
            );

            // Try to clear the cached provider if possible
            try {
              if (window.ethereum._metamask?.clearCachedProvider) {
                await window.ethereum._metamask.clearCachedProvider();
                // Don't log success - reduce noise
              }
            } catch (clearError) {
              console.error('Error clearing cached provider:', clearError);
            }
          }
        }
      }
    };

    // Check for pending requests on mount
    checkForPendingRequests();

    // Add listeners for MetaMask events only if it's installed
    const handleAccountsChanged = (accounts: string[]) => {
      // Only log if accounts array is empty (disconnected) to reduce noise
      if (accounts.length === 0) {
        console.log('MetaMask disconnected');
      }
    };

    const handleChainChanged = () => {
      // Reload the page when the chain changes as recommended by MetaMask
      window.location.reload();
    };

    const handleConnect = () => {
      // Don't log connect events to reduce noise
    };

    const handleDisconnect = () => {
      console.log('MetaMask disconnected');
    };

    if (window.ethereum) {
      try {
        window.ethereum.on('accountsChanged', handleAccountsChanged);
        window.ethereum.on('chainChanged', handleChainChanged);
        window.ethereum.on('connect', handleConnect);
        window.ethereum.on('disconnect', handleDisconnect);
      } catch (error) {
        console.error('Error setting up MetaMask event listeners:', error);
      }
    }

    // Clean up event listeners
    return () => {
      if (window.ethereum) {
        try {
          window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
          window.ethereum.removeListener('chainChanged', handleChainChanged);
          window.ethereum.removeListener('connect', handleConnect);
          window.ethereum.removeListener('disconnect', handleDisconnect);
        } catch (error) {
          console.error('Error removing MetaMask event listeners:', error);
        }
      }
    };
  }, []);

  // Don't block rendering, always return the provider
  return (
    <WagmiProvider config={config} initialState={initialState}>
      <QueryClientProvider client={queryClient}>
        <CircleWebProvider>{children}</CircleWebProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
