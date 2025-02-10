import { useQuery } from '@tanstack/react-query';
import type { NetworkWithTokens } from '@/types/api';

/**
 * useNetworks hook
 * Fetches networks with their associated tokens
 */
export function useNetworks() {
  return useQuery<NetworkWithTokens[]>({
    queryKey: ['networks'],
    queryFn: async () => {
      const response = await fetch('/api/networks');
      if (!response.ok) {
        throw new Error('Failed to fetch networks');
      }
      return response.json();
    },
  });
}
