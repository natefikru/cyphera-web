import { getAPI } from '@/lib/api-instance';
import { requireAuth } from '@/lib/session';
import { notFound } from 'next/navigation';
import { CircleWalletDetailView } from '@/components/wallets/circle-wallet-detail-view';

/**
 * Wallet detail page for Circle wallets
 * Displays detailed information and actions for a Circle wallet
 */
export default async function WalletDetailPage({ params }: { params: { id: string } }) {
  // Ensure user is authenticated
  await requireAuth();

  // Get wallet data from the API
  const api = await getAPI();
  const wallet = await api.wallets.getWalletById(params.id).catch(() => null);

  // Check if wallet exists and is a Circle wallet
  if (!wallet || !wallet.metadata?.circleWalletID) {
    notFound();
  }

  return (
    <div className="container py-8 max-w-5xl">
      <h1 className="text-2xl font-bold mb-6">Wallet Details</h1>
      <CircleWalletDetailView walletId={params.id} initialWallet={wallet} />
    </div>
  );
}
