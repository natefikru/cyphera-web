import { useQuery } from '@tanstack/react-query';
import type { WalletResponse } from '@/types/wallet';

/**
 * useWallets hook
 * Fetches wallets for the current account
 */
export function useWallets() {
  return useQuery<WalletResponse[]>({
    queryKey: ['wallets'],
    queryFn: async () => {
      const response = await fetch('/api/wallets');
      if (!response.ok) {
        throw new Error('Failed to fetch wallets');
      }
      return response.json();
    },
  });
}
