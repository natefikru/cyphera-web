'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { DeleteWalletButton } from '@/components/wallets/delete-wallet-button';
import type { WalletResponse } from '@/types/api';
import { Shield, ArrowUpRight, ArrowDownLeft, ExternalLink, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';
import { useToast } from '@/components/ui/use-toast';
import { CircleAPI } from '@/services/cyphera-api/circle';

interface WalletListProps {
  initialWallets: WalletResponse[];
}

/**
 * WalletList component
 * Displays a list of connected wallets with their details and actions
 * Special handling for Circle wallets with additional features
 */
export function WalletList({ initialWallets }: WalletListProps) {
  const [wallets, setWallets] = useState<WalletResponse[]>(initialWallets);
  const [walletBalances, setWalletBalances] = useState<
    Record<string, { balance: string; tokenSymbol: string }>
  >({});
  const [loadingBalances, setLoadingBalances] = useState<Record<string, boolean>>({});
  const router = useRouter();
  const { toast } = useToast();

  // Handle wallet deletion
  const handleWalletDeleted = (deletedWalletId: string) => {
    setWallets((currentWallets) =>
      currentWallets.filter((wallet) => wallet.id !== deletedWalletId)
    );
  };

  // Helper to determine if a wallet is a Circle wallet
  const isCircleWallet = (wallet: WalletResponse) => {
    return (
      (typeof wallet.metadata?.wallet_type === 'string' &&
        wallet.metadata.wallet_type === 'circle_wallet') ||
      wallet.metadata?.circleWalletID !== undefined ||
      wallet.metadata?.circleUserID !== undefined
    );
  };

  // Load balances for Circle wallets
  useEffect(() => {
    const fetchCircleWalletBalances = async () => {
      const circleAPI = new CircleAPI();

      for (const wallet of wallets) {
        if (isCircleWallet(wallet)) {
          try {
            // Set loading state for this wallet
            setLoadingBalances((prev) => ({ ...prev, [wallet.id]: true }));

            // Skip if we already have the balance (to avoid unnecessary API calls)
            if (walletBalances[wallet.id]) continue;

            // Only fetch balance if we have a Circle wallet ID
            const circleWalletId = wallet.metadata?.circleWalletID as string;
            if (!circleWalletId) continue;

            // Fetch balance from our backend (which gets it from Circle)
            const balance = await circleAPI.getWalletBalance(circleWalletId);

            // Store the balance in our state
            setWalletBalances((prev) => ({
              ...prev,
              [wallet.id]: {
                balance: balance.balance,
                tokenSymbol: balance.tokenSymbol,
              },
            }));
          } catch (error) {
            console.error(`Error fetching balance for wallet ${wallet.id}:`, error);
            // We don't show an error toast here to avoid UI clutter
          } finally {
            // Clear loading state
            setLoadingBalances((prev) => ({ ...prev, [wallet.id]: false }));
          }
        }
      }
    };

    fetchCircleWalletBalances();
  }, [wallets]);

  // Handle navigation to wallet detail page
  const handleViewWallet = (wallet: WalletResponse) => {
    if (isCircleWallet(wallet)) {
      // Navigate to wallet details page
      router.push(`/wallets/${wallet.id}/details`);
    } else {
      // Just show a toast for non-Circle wallets (or implement your preferred behavior)
      toast({
        title: 'Wallet Details',
        description: 'Detailed view only available for Circle wallets',
      });
    }
  };

  // Handle deposit to wallet (for Circle wallets)
  const handleDeposit = (wallet: WalletResponse) => {
    if (isCircleWallet(wallet)) {
      router.push(`/wallets/${wallet.id}/deposit`);
    }
  };

  // Handle sending from wallet (for Circle wallets)
  const handleSend = (wallet: WalletResponse) => {
    if (isCircleWallet(wallet)) {
      router.push(`/wallets/${wallet.id}/send`);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Connected Wallets</CardTitle>
            <CardDescription>Manage your connected wallets</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {wallets.map((wallet) => (
            <div
              key={wallet.id}
              className="flex flex-col p-4 border rounded-lg hover:border-slate-300 dark:hover:border-slate-600 transition-colors"
            >
              {/* Wallet header with info and label */}
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <p className="font-medium">
                      {wallet.nickname || 'Unnamed Wallet'}
                      {wallet.is_primary && (
                        <span className="ml-2 text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded dark:bg-blue-900 dark:text-blue-200">
                          Primary
                        </span>
                      )}
                      {isCircleWallet(wallet) && (
                        <span className="ml-2 text-xs bg-emerald-100 text-emerald-800 px-2 py-1 rounded dark:bg-emerald-900 dark:text-emerald-200 flex items-center gap-1">
                          <Shield className="h-3 w-3" />
                          Circle
                        </span>
                      )}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <code className="text-sm bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded">
                      {wallet.wallet_address}
                    </code>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(wallet.wallet_address);
                        toast({ description: 'Address copied to clipboard' });
                      }}
                      className="text-xs text-blue-500 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
                    >
                      Copy
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {isCircleWallet(wallet) && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleViewWallet(wallet)}
                      className="flex items-center gap-1"
                    >
                      Details
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  )}
                  <DeleteWalletButton
                    walletId={wallet.id}
                    onDeleted={() => handleWalletDeleted(wallet.id)}
                  />
                </div>
              </div>

              {/* Circle wallet balance and actions */}
              {isCircleWallet(wallet) && (
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <div className="bg-slate-50 dark:bg-slate-800 rounded-md p-3">
                    <p className="text-xs text-muted-foreground mb-1">Balance</p>
                    <p className="font-medium">
                      {loadingBalances[wallet.id] ? (
                        <span className="text-sm opacity-70">Loading...</span>
                      ) : walletBalances[wallet.id] ? (
                        <span>
                          {String(walletBalances[wallet.id]?.balance || '')}{' '}
                          {String(walletBalances[wallet.id]?.tokenSymbol || '')}
                        </span>
                      ) : (
                        <span className="text-sm opacity-70">Not available</span>
                      )}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 justify-end">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex items-center gap-1"
                      onClick={() => handleDeposit(wallet)}
                    >
                      <ArrowDownLeft className="h-3.5 w-3.5" />
                      Deposit
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex items-center gap-1"
                      onClick={() => handleSend(wallet)}
                    >
                      <ArrowUpRight className="h-3.5 w-3.5" />
                      Send
                    </Button>
                  </div>
                </div>
              )}

              {/* External link for blockchain explorer */}
              {isCircleWallet(wallet) && wallet.metadata?.chainID && (
                <div className="mt-2">
                  <a
                    href={`https://sepolia.etherscan.io/address/${wallet.wallet_address}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-blue-500 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 flex items-center gap-1"
                  >
                    <ExternalLink className="h-3 w-3" />
                    View on Explorer
                  </a>
                </div>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
