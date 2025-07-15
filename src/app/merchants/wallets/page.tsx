'use client';

import { useWalletsPageData } from '@/lib/hooks/use-merchant-data';
import { Suspense } from 'react';
import dynamic from 'next/dynamic';

// Dynamically import components to reduce initial bundle size
const PageHeader = dynamic(
  () => import('@/components/page-header').then((mod) => ({ default: mod.PageHeader })),
  {
    loading: () => <div className="h-12 w-full bg-muted animate-pulse rounded-md" />,
    ssr: false,
  }
);

const PageContainer = dynamic(
  () => import('@/components/page-container').then((mod) => ({ default: mod.PageContainer })),
  {
    loading: () => <div className="h-screen w-full bg-muted animate-pulse rounded-md" />,
    ssr: false,
  }
);

const WalletList = dynamic(
  () => import('@/components/wallets/wallet-list').then((mod) => ({ default: mod.WalletList })),
  {
    loading: () => <div className="h-64 w-full bg-muted animate-pulse rounded-md" />,
    ssr: false,
  }
);

const WalletActions = dynamic(
  () =>
    import('@/components/wallets/wallet-actions').then((mod) => ({ default: mod.WalletActions })),
  {
    loading: () => <div className="h-10 w-full bg-muted animate-pulse rounded-md" />,
    ssr: false,
  }
);

/**
 * Wallets page component
 * Lists all wallets for the current account
 */
export default function WalletsPage() {
  const { wallets, networks, isLoading: loading, error } = useWalletsPageData();

  if (loading) {
    return (
      <Suspense fallback={<div className="h-screen w-full bg-muted animate-pulse rounded-md" />}>
        <PageContainer>
          <div className="h-12 w-full bg-muted animate-pulse rounded-md" />
          <div className="flex items-center justify-center py-8">
            <div className="text-muted-foreground">Loading wallets...</div>
          </div>
        </PageContainer>
      </Suspense>
    );
  }

  if (error) {
    return (
      <Suspense fallback={<div className="h-screen w-full bg-muted animate-pulse rounded-md" />}>
        <PageContainer>
          <div className="h-12 w-full bg-muted animate-pulse rounded-md" />
          <div className="flex items-center justify-center py-8">
            <div className="text-red-500">Error: {error.message}</div>
          </div>
        </PageContainer>
      </Suspense>
    );
  }

  const safeWallets = wallets || [];
  const safeNetworks = networks || [];

  return (
    <Suspense fallback={<div className="h-screen w-full bg-muted animate-pulse rounded-md" />}>
      <PageContainer>
        <Suspense fallback={<div className="h-12 w-full bg-muted animate-pulse rounded-md" />}>
          <PageHeader title="Wallets" />
        </Suspense>
        <div className="flex flex-col space-y-6">
          <Suspense fallback={<div className="h-10 w-full bg-muted animate-pulse rounded-md" />}>
            <WalletActions networks={safeNetworks} />
          </Suspense>
          <Suspense fallback={<div className="h-64 w-full bg-muted animate-pulse rounded-md" />}>
            <WalletList initialWallets={safeWallets} networks={safeNetworks} />
          </Suspense>
        </div>
      </PageContainer>
    </Suspense>
  );
}
