import { redirect } from 'next/navigation';
import { PageHeader } from '@/components/page-header';
import { PageContainer } from '@/components/page-container';
import { WalletList } from '@/components/wallets/wallet-list';
import { WalletActions } from '@/components/wallets/wallet-actions';
import { getServerSession } from '@/lib/session';
import { getAPI } from '@/lib/api-instance';

// Ensure page is always dynamic and never cached
export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

/**
 * Server-side function to fetch wallets
 */
async function getWallets() {
  const session = await getServerSession();
  if (!session?.user) {
    redirect('/');
  }

  const api = await getAPI();
  const wallets = await api.wallets.listWallets();
  return wallets;
}

/**
 * Server-side function to fetch networks
 */
async function getNetworks() {
  try {
    const session = await getServerSession();
    if (!session?.user) {
      redirect('/');
    }

    const api = await getAPI();
    const networks = await api.networks.getNetworksWithTokens();
    return networks;
  } catch (error) {
    console.error('Error fetching networks:', error);
    return [];
  }
}

/**
 * Wallets page component
 * Lists all wallets for the current account
 */
export default async function WalletsPage() {
  const [wallets, networks] = await Promise.all([getWallets(), getNetworks()]);

  return (
    <PageContainer>
      <PageHeader title="Wallets" />
      <div className="flex flex-col space-y-6">
        <WalletActions />
        <WalletList initialWallets={wallets} networks={networks} />
      </div>
    </PageContainer>
  );
}
