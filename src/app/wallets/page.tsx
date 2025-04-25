import { PageHeader } from '@/components/page-header';
import { PageContainer } from '@/components/page-container';
import { WalletList } from '@/components/wallets/wallet-list';
import { WalletActions } from '@/components/wallets/wallet-actions';
import { getAPIContext } from '@/lib/cyphera-api/server-api';
import { requireAuth } from '@/lib/auth/require-auth';

// Ensure page is always dynamic and never cached
export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

/**
 * Server-side function to fetch wallets with context
 */
async function getWallets() {
  await requireAuth();
  const { api, userContext } = await getAPIContext();
  const wallets = await api.wallets.listWallets(userContext);
  return wallets;
}

/**
 * Server-side function to fetch networks with context
 */
async function getNetworks() {
  try {
    await requireAuth();
    const { api, userContext } = await getAPIContext();
    const networks = await api.networks.getNetworksWithTokens(userContext);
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

  const { userContext } = await getAPIContext();

  return (
    <PageContainer>
      <PageHeader title="Wallets" />
      <div className="flex flex-col space-y-6">
        {/* Conditionally render WalletActions only if workspaceId exists */}
        {userContext?.workspace_id && <WalletActions />}
        <WalletList initialWallets={wallets} networks={networks} />
      </div>
    </PageContainer>
  );
}
