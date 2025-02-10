'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AddWalletDialog } from '@/components/wallets/connect-wallet-dialog';
import { DeleteWalletButton } from '@/components/wallets/delete-wallet-button';
import type { WalletResponse } from '@/types/api';

interface WalletListProps {
  initialWallets: WalletResponse[];
}

/**
 * WalletList component
 * Displays a list of connected wallets with their details and actions
 */
export function WalletList({ initialWallets }: WalletListProps) {
  const [wallets, setWallets] = useState<WalletResponse[]>(initialWallets);

  const handleWalletDeleted = (deletedWalletId: string) => {
    setWallets((currentWallets) =>
      currentWallets.filter((wallet) => wallet.id !== deletedWalletId)
    );
  };

  const handleWalletCreated = async () => {
    try {
      const response = await fetch('/api/wallets');
      if (!response.ok) {
        throw new Error('Failed to fetch wallets');
      }
      const updatedWallets = await response.json();
      setWallets(updatedWallets);
    } catch (error) {
      console.error('Error refreshing wallets:', error);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Connected Wallets</CardTitle>
            <CardDescription>Manage your connected wallets and their settings</CardDescription>
          </div>
          <AddWalletDialog onWalletCreated={handleWalletCreated} />
        </div>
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
              <DeleteWalletButton
                walletId={wallet.id}
                onDeleted={() => handleWalletDeleted(wallet.id)}
              />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
