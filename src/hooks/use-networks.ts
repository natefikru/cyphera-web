import { useQuery } from '@tanstack/react-query';
import type { NetworkResponse } from '@/types/api';

/**
 * useNetworks hook
 * Fetches networks with their associated tokens
 */
export function useNetworks() {
  return useQuery<NetworkResponse[]>({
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
