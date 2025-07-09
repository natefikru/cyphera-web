'use client';

import { PageHeader } from '@/components/page-header';
import { PageContainer } from '@/components/page-container';
import { WalletList } from '@/components/wallets/wallet-list';
import { WalletActions } from '@/components/wallets/wallet-actions';
import type { WalletResponse } from '@/types/wallet';
import { useEffect, useState } from 'react';
import { NetworkWithTokensResponse } from '@/types/network';

/**
 * Wallets page component
 * Lists all wallets for the current account
 */
export default function WalletsPage() {
  const [wallets, setWallets] = useState<WalletResponse[]>([]);
  const [networks, setNetworks] = useState<NetworkWithTokensResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);
        
        // Fetch wallets and networks in parallel
        const [walletsResponse, networksResponse] = await Promise.all([
          fetch('/api/wallets'),
          fetch('/api/networks?active=true')
        ]);

        if (!walletsResponse.ok) {
          throw new Error(`Failed to fetch wallets: ${walletsResponse.statusText}`);
        }

        if (!networksResponse.ok) {
          throw new Error(`Failed to fetch networks: ${networksResponse.statusText}`);
        }

        const walletsData = await walletsResponse.json();
        const networksData = await networksResponse.json();

        setWallets(walletsData || []);
        setNetworks(networksData || []);
      } catch (err) {
        console.error('Failed to fetch data:', err);
        setError(err instanceof Error ? err.message : 'Failed to fetch data');
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  if (loading) {
    return (
      <PageContainer>
        <PageHeader title="Wallets" />
        <div className="flex items-center justify-center py-8">
          <div className="text-muted-foreground">Loading wallets...</div>
        </div>
      </PageContainer>
    );
  }

  if (error) {
    return (
      <PageContainer>
        <PageHeader title="Wallets" />
        <div className="flex items-center justify-center py-8">
          <div className="text-red-500">Error: {error}</div>
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <PageHeader title="Wallets" />
      <div className="flex flex-col space-y-6">
        <WalletActions networks={networks} />
        <WalletList initialWallets={wallets} networks={networks} />
      </div>
    </PageContainer>
  );
}
