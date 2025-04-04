'use client';

import { getServerSession } from '@/lib/session';
import { redirect, useSearchParams } from 'next/navigation';
import { PageHeader } from '@/components/page-header';
import { PageContainer } from '@/components/page-container';
import { WalletList } from '@/components/wallets/wallet-list';
import { WalletActions } from '@/components/wallets/wallet-actions';
import { getAPI } from '@/lib/api-instance';
import { useState, useEffect } from 'react';
import type { WalletResponse } from '@/types/api';

export const dynamic = 'force-dynamic'; // Opt out of static rendering

/**
 * Wallets page component
 * Lists all wallets for the current account
 */
export default function WalletsPage() {
  const [wallets, setWallets] = useState<WalletResponse[]>([]);
  const searchParams = useSearchParams();

  // Check authentication on mount
  useEffect(() => {
    const checkAuth = async () => {
      const session = await getServerSession();
      if (!session?.user) {
        redirect('/');
      }
    };

    checkAuth();
  }, []);

  // Load wallets on mount and when actions occur
  useEffect(() => {
    const loadWallets = async () => {
      try {
        const api = await getAPI();
        const fetchedWallets = await api.wallets.listWallets();
        setWallets(fetchedWallets);
      } catch (error) {
        console.error('Failed to load wallets:', error);
      }
    };

    loadWallets();

    // Check URL parameters for actions
    if (searchParams) {
      const action = searchParams.get('action');
      if (action) {
        // Clear the URL parameter after loading to prevent repeated actions
        window.history.replaceState({}, '', '/wallets');
      }
    }
  }, [searchParams]);

  return (
    <PageContainer>
      <PageHeader title="Wallets" />
      <div className="flex flex-col space-y-6">
        <WalletActions />
        <WalletList initialWallets={wallets} />
      </div>
    </PageContainer>
  );
}
