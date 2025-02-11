'use client';

import { createWeb3Modal } from '@web3modal/wagmi/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { State, WagmiProvider } from 'wagmi';
import { config } from '@/lib/web3/config';
import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';

// Create query client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false, // Disable retries by default
      refetchOnWindowFocus: false, // Disable refetching on window focus
    },
  },
});

interface Web3ProviderProps {
  children: ReactNode;
  initialState?: State;
}

export function Web3Provider({ children, initialState }: Web3ProviderProps) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Initialize Web3Modal
    createWeb3Modal({
      wagmiConfig: config,
      projectId: process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID!,
      defaultChain: config.chains[0],
      themeMode: 'dark',
      themeVariables: {
        '--w3m-font-family': 'inherit',
      },
    });
    setReady(true);
  }, []);

  if (!ready) return null;

  return (
    <WagmiProvider config={config} initialState={initialState}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </WagmiProvider>
  );
}
