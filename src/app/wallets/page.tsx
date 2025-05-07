import { PageHeader } from '@/components/page-header';
import { PageContainer } from '@/components/page-container';
import { WalletList } from '@/components/wallets/wallet-list';
import { WalletActions } from '@/components/wallets/wallet-actions';
import { getAPIContext } from '@/lib/cyphera-api/server-api';
import { requireAuth } from '@/lib/auth/require-auth';
import type { WalletResponse, NetworkResponse } from '@/types/api';

// Ensure page is always dynamic and never cached
export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

/**
 * Fetches all wallets for the current user
 */
async function getWallets(): Promise<WalletResponse[]> {
  await requireAuth();
  const { api, userContext } = await getAPIContext();
  try {
    const wallets = await api.wallets.listWallets(userContext);
    return wallets || [];
  } catch (error) {
    console.error('Failed to fetch wallets:', error);
    return [];
  }
}

/**
 * Fetches all active networks (including testnets)
 */
async function getNetworks(): Promise<NetworkResponse[]> {
  try {
    // Construct absolute URL for server-side fetch
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const apiUrl = `${baseUrl}/api/networks?active=true`;

    // Fetch all active networks (mainnet and testnet) by omitting testnet param
    // Use the API route instead of direct service call
    const response = await fetch(apiUrl, {
      // Use absolute URL
      cache: 'no-store', // Maintain no-store if needed for dynamic data
    });

    if (!response.ok) {
      let errorMsg = `Failed to fetch networks: ${response.status}`;
      try {
        const errorData = await response.json();
        errorMsg = errorData.error || errorMsg;
      } catch {
        // Ignore if response wasn't JSON
      }
      throw new Error(errorMsg);
    }

    // API route returns the array directly
    const networks: NetworkResponse[] = await response.json();
    return networks;
  } catch (error) {
    console.error('Failed to fetch networks:', error);
    return [];
  }
}

/**
 * Wallets page component
 * Lists all wallets for the current account
 */
export default async function WalletsPage() {
  // Fetch wallets and networks in parallel
  const [wallets, networks] = await Promise.all([getWallets(), getNetworks()]);

  const { userContext } = await getAPIContext();

  return (
    <PageContainer>
      <PageHeader title="Wallets" />
      <div className="flex flex-col space-y-6">
        {/* Pass networks prop to WalletActions */}
        {userContext?.workspace_id && <WalletActions networks={networks} />}
        <WalletList initialWallets={wallets} networks={networks} />
      </div>
    </PageContainer>
  );
}
