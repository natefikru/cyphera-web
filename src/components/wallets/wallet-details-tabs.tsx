'use client';

import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CircleWalletBalances } from '@/components/wallets/circle-wallet-balances';
import { CircleWalletRecovery } from '@/components/wallets/circle-wallet-recovery';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Wallet, KeyRound, AlertTriangle } from 'lucide-react';
import { WalletResponse } from '@/types/api';
import { CreateTransactionDialog } from '@/components/transactions/create-transaction-dialog';
import { CircleWalletTransaction } from './circle-wallet-transaction';
import { CircleWalletHistory } from './circle-wallet-history';

interface WalletDetailsTabsProps {
  wallet: WalletResponse;
}

export function WalletDetailsTabs({ wallet }: WalletDetailsTabsProps) {
  const [isCreateTransactionOpen, setIsCreateTransactionOpen] = useState(false);

  // Check if this is a Circle wallet
  const isCircleWallet = wallet.wallet_type === 'circle_wallet' || Boolean(wallet.circle_data);

  const handleRefreshWalletData = () => {
    // Refresh wallet data - to be implemented
    window.location.reload();
  };

  return (
    <Tabs defaultValue="overview" className="space-y-4">
      <TabsList className="grid w-full grid-cols-3 lg:w-auto">
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="transactions">Transactions</TabsTrigger>
        <TabsTrigger value="settings">Settings</TabsTrigger>
      </TabsList>

      {/* Overview Tab */}
      <TabsContent value="overview" className="space-y-6">
        {isCircleWallet && <CircleWalletBalances wallet={wallet} />}

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Wallet Details</CardTitle>
            <CardDescription>View and manage your wallet information</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <h3 className="font-medium">Wallet Information</h3>
                <div className="text-sm text-muted-foreground space-y-1">
                  <p>
                    <span className="font-medium">Address:</span> {wallet.wallet_address}
                  </p>
                  <p>
                    <span className="font-medium">Network:</span> {wallet.network_type}
                  </p>
                  {wallet.nickname && (
                    <p>
                      <span className="font-medium">Nickname:</span> {wallet.nickname}
                    </p>
                  )}
                  {wallet.is_primary && (
                    <p>
                      <span className="font-medium">Status:</span> Primary Wallet
                    </p>
                  )}
                </div>
              </div>

              {isCircleWallet && (
                <div className="space-y-2">
                  <h3 className="font-medium">Security Information</h3>
                  <div className="text-sm text-muted-foreground space-y-1">
                    <p>
                      <span className="font-medium">PIN Protected:</span> Yes
                    </p>
                    <p>
                      <span className="font-medium">State:</span>{' '}
                      {wallet.circle_data?.state || 'Unknown'}
                    </p>
                    {wallet.circle_data?.chain_id && (
                      <p>
                        <span className="font-medium">Chain ID:</span> {wallet.circle_data.chain_id}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2 pt-4">
              {isCircleWallet ? (
                <>
                  <Button
                    className="gap-2"
                    onClick={() => {
                      window.open(
                        `https://${wallet.circle_data?.chain_id === 1 ? '' : 'testnet.'}explorer.circle.com/address/${wallet.wallet_address}`,
                        '_blank'
                      );
                    }}
                  >
                    <Wallet className="h-4 w-4" />
                    View on Circle Explorer
                  </Button>
                </>
              ) : (
                <Button className="gap-2" disabled>
                  <Wallet className="h-4 w-4" />
                  Standard Wallet
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </TabsContent>

      {/* Transactions Tab */}
      <TabsContent value="transactions" className="space-y-6">
        {isCircleWallet ? (
          <>
            <CircleWalletTransaction wallet={wallet} onSuccess={handleRefreshWalletData} />
            <CircleWalletHistory wallet={wallet} />
          </>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Transactions</CardTitle>
              <CardDescription>View and manage your wallet transactions</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-md border p-8 text-center">
                <p className="text-muted-foreground">
                  Transaction history is not available for standard wallets
                </p>
              </div>
            </CardContent>
          </Card>
        )}
      </TabsContent>

      {/* Settings Tab */}
      <TabsContent value="settings" className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Wallet Settings</CardTitle>
            <CardDescription>Configure your wallet preferences</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-4">
              <h3 className="font-medium text-base">General Settings</h3>
              <div className="grid grid-cols-2 gap-4">
                <Button variant="outline" disabled>
                  Set as Primary
                </Button>
                <Button variant="outline" disabled>
                  Update Nickname
                </Button>
              </div>
            </div>

            {isCircleWallet && (
              <div className="space-y-4">
                <h3 className="font-medium text-base">Security Settings</h3>
                <div className="grid grid-cols-1 gap-4">
                  <Card className="border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/20">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm flex items-center gap-1 text-amber-800 dark:text-amber-400">
                        <AlertTriangle className="h-4 w-4" />
                        Wallet Security
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="text-xs text-amber-800 dark:text-amber-400">
                      <p>
                        Your Circle wallet is protected by a PIN. If you forget your PIN, you can
                        recover access by answering your security questions.
                      </p>
                    </CardContent>
                  </Card>

                  <div className="grid grid-cols-2 gap-4">
                    <Button variant="outline" className="gap-2">
                      <KeyRound className="h-4 w-4" />
                      Update PIN
                    </Button>
                    <CircleWalletRecovery wallet={wallet} />
                  </div>
                </div>
              </div>
            )}

            <div className="pt-4">
              <Button variant="destructive" className="w-full" disabled>
                Remove Wallet
              </Button>
            </div>
          </CardContent>
        </Card>
      </TabsContent>

      {/* Transaction Dialog */}
      {isCircleWallet && (
        <CreateTransactionDialog
          open={isCreateTransactionOpen}
          onOpenChange={setIsCreateTransactionOpen}
          wallet={wallet}
        />
      )}
    </Tabs>
  );
}
