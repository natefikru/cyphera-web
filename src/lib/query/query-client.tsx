'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactNode, useState } from 'react';

// Cache durations based on data freshness requirements
const CACHE_DURATIONS = {
  user: 5 * 60 * 1000, // 5 minutes
  products: 10 * 60 * 1000, // 10 minutes
  networks: 30 * 60 * 1000, // 30 minutes (rarely change)
  wallets: 5 * 60 * 1000, // 5 minutes
  customers: 2 * 60 * 1000, // 2 minutes
  subscriptions: 2 * 60 * 1000, // 2 minutes
  transactions: 1 * 60 * 1000, // 1 minute (frequently updated)
};

function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 2 * 60 * 1000, // 2 minutes default
        gcTime: 10 * 60 * 1000, // 10 minutes garbage collection
        retry: 3,
        refetchOnWindowFocus: false,
        refetchOnReconnect: true,
      },
      mutations: {
        retry: 1,
      },
    },
  });
}

export function QueryProvider({ children }: { children: ReactNode }) {
  // Create client in state to ensure it's stable across renders
  const [queryClient] = useState(() => createQueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
}

export { CACHE_DURATIONS }; 