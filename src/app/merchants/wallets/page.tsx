'use client';

import { PageHeader } from '@/components/page-header';
import { PageContainer } from '@/components/page-container';
import { WalletList } from '@/components/wallets/wallet-list';
import { WalletActions } from '@/components/wallets/wallet-actions';
import { useWalletsPageData } from '@/lib/hooks/use-merchant-data';

/**
 * Wallets page component
 * Lists all wallets for the current account
 */
export default function WalletsPage() {
  const { wallets, networks, isLoading: loading, error } = useWalletsPageData();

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
          <div className="text-red-500">Error: {error.message}</div>
        </div>
      </PageContainer>
    );
  }

  const safeWallets = wallets || [];
  const safeNetworks = networks || [];

  return (
    <PageContainer>
      <PageHeader title="Wallets" />
      <div className="flex flex-col space-y-6">
        <WalletActions networks={safeNetworks} />
        <WalletList initialWallets={safeWallets} networks={safeNetworks} />
      </div>
    </PageContainer>
  );
}
