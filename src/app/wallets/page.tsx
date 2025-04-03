import { redirect } from 'next/navigation';
import { getServerSession } from '@/lib/session';
import { WalletList } from '@/components/wallets/wallet-list';
import { PageHeader } from '@/components/page-header';
import { PageContainer } from '@/components/page-container';
import { getAPI } from '@/lib/api-instance';
import { WalletActions } from '@/components/wallets/wallet-actions';

export const dynamic = 'force-dynamic'; // Opt out of static rendering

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
 * Wallets page component
 * Lists all wallets for the current account, including both
 * regular and Circle user-controlled wallets
 */
export default async function WalletsPage() {
  const session = await getServerSession();
  if (!session?.user) {
    redirect('/');
  }

  const wallets = await getWallets();

  return (
    <PageContainer>
      <PageHeader title="Wallets" action={<WalletActions />} />
      <WalletList initialWallets={wallets} />
    </PageContainer>
  );
}
