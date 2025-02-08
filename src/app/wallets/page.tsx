'use server';

import { getSession } from '@auth0/nextjs-auth0';
import { redirect } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { MainSidebar } from '@/components/layout/main-sidebar';
import { getAPI, updateAPISession } from '@/lib/api-instance';
import type { WalletResponse } from '@/types/api';
import { AddWalletDialog } from '@/components/wallets/connect-wallet-dialog';
import { DeleteWalletButton } from '@/components/wallets/delete-wallet-button';

export default async function WalletsPage() {
  const session = await getSession();

  if (!session?.user) {
    redirect('/');
  }

  // Fetch wallets
  updateAPISession(session);
  const api = getAPI();
  const wallets: WalletResponse[] = await api.wallets.listWallets();

  return (
    <div className="flex h-screen bg-white dark:bg-neutral-900">
      <MainSidebar />
      <main className="flex-1 overflow-y-auto">
        <div className="container mx-auto p-8 space-y-6">
          <div className="flex items-center justify-between">
            <h1 className="text-3xl font-bold">Wallets</h1>
            <AddWalletDialog />
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Connected Wallets</CardTitle>
              <CardDescription>Manage your connected wallets and their settings</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {wallets.map((wallet) => (
                  <div
                    key={wallet.id}
                    className="flex items-center justify-between p-4 border rounded-lg"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <p className="font-medium">
                          {wallet.nickname || 'Unnamed Wallet'}
                          {wallet.is_primary && (
                            <span className="ml-2 text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded dark:bg-blue-900 dark:text-blue-200">
                              Primary
                            </span>
                          )}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <code className="text-sm bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded">
                          {wallet.wallet_address}
                        </code>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {wallet.ens && `ENS: ${wallet.ens}`}
                        {wallet.last_used_at &&
                          `${wallet.ens ? ' • ' : ''}Last used: ${new Date(wallet.last_used_at * 1000).toLocaleDateString()}`}
                      </p>
                    </div>
                    <DeleteWalletButton walletId={wallet.id} />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
